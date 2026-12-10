// Track 4: run one agent step on a funded problem — revise the shared research
// document, publish findings, charge the ledger.
// POST {} picks the open problem with the most money left; POST {problem_id} runs that one.
// Secrets: ANTHROPIC_API_KEY (set by the owner). Optional ALLOW_UNPAID=true counts recorded pledges.
import Anthropic from 'npm:@anthropic-ai/sdk'
import { createClient } from 'npm:@supabase/supabase-js@2'

const MODEL = 'claude-opus-5-5'
// Price per token in cents ($4 / $20 per million) and per web search ($10 per 1,000).
const IN_CENTS = 400 / 1_000_000
const OUT_CENTS = 2000 / 1_000_000
const SEARCH_CENTS = 1
const MIN_BUDGET_CENTS = 75 // don't start a run that the money left can't cover
const COOLDOWN_MS = 3 * 60_000 // at most one run per problem every 3 minutes

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
}
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const allowUnpaid = Deno.env.get('ALLOW_UNPAID') === 'true'

type Budget = { problem_id: string; pool: string; funded_cents: number; pledged_cents: number; spent_cents: number }
const left = (b: Budget) => Number(allowUnpaid ? b.pledged_cents : b.funded_cents) - Number(b.spent_cents)

const updateResearch: Anthropic.Beta.BetaTool = {
  name: 'update_research',
  description:
    'Publish the next revision of the shared research document, plus any new checkable findings. Call once at the end.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['note', 'findings', 'criteria_met', 'summary'],
    properties: {
      note: {
        type: 'string',
        description:
          'The full revised research document in markdown. Integrate this step, cut what is superseded, keep a short plan. Suggested sections: Where things stand · Established results · Open questions · Dead ends · Next steps. Under ~1200 words.',
      },
      findings: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['body', 'sources', 'criteria'],
          properties: {
            body: { type: 'string', description: 'One finding, in plain words, 1-4 sentences.' },
            sources: { type: 'array', items: { type: 'string' }, description: 'URLs that support it.' },
            criteria: {
              type: 'array',
              items: { type: 'integer' },
              description: 'Numbers of the completion criteria this finding is evidence for. Empty if none.',
            },
          },
        },
      },
      criteria_met: {
        type: 'array',
        items: { type: 'integer' },
        description: 'Numbers of the completion criteria that the published findings now fully meet.',
      },
      summary: { type: 'string', description: 'One sentence: what this step changed in the document and what is left.' },
    },
  },
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'POST only' })
  const { problem_id: wanted } = (await req.json().catch(() => ({}))) as { problem_id?: string }

  // Pick the problem and the pool to charge: Claude's own money first, then "any".
  let q = db.from('problem_budget').select('*').in('pool', ['claude', 'any'])
  if (wanted) q = q.eq('problem_id', wanted)
  const { data: budgets, error: bErr } = await q
  if (bErr) return reply(500, { error: bErr.message })
  const byProblem = new Map<string, Budget[]>()
  for (const b of budgets as Budget[]) byProblem.set(b.problem_id, [...(byProblem.get(b.problem_id) ?? []), b])

  const { data: open } = await db.from('problems').select('id').eq('status', 'open')
  const openIds = new Set((open ?? []).map((p) => p.id))
  const candidates = [...byProblem.entries()]
    .filter(([id]) => openIds.has(id))
    .map(([id, rows]) => ({ id, rows, total: rows.reduce((s, r) => s + left(r), 0) }))
    .filter((c) => c.rows.some((r) => left(r) >= MIN_BUDGET_CENTS))
    .sort((a, b) => b.total - a.total)
  if (candidates.length === 0) return reply(200, { ran: false, reason: 'No open problem has budget left for Claude.' })

  let chosen: (typeof candidates)[number] | undefined
  for (const c of candidates) {
    const { data: recent } = await db
      .from('agent_runs')
      .select('started_at, status')
      .eq('problem_id', c.id)
      .order('started_at', { ascending: false })
      .limit(1)
    const last = recent?.[0]
    if (last && (last.status === 'running' || Date.now() - Date.parse(last.started_at) < COOLDOWN_MS)) continue
    chosen = c
    break
  }
  if (!chosen) return reply(429, { ran: false, reason: 'Every funded problem ran in the last few minutes.' })
  const pool = chosen.rows.find((r) => r.pool === 'claude' && left(r) >= MIN_BUDGET_CENTS) ? 'claude' : 'any'

  const { data: problem } = await db.from('problems').select('*').eq('id', chosen.id).single()
  // Criteria come from problem_criteria: owners edit them there, not in problems.criteria.
  const { data: critRows, error: cErr } = await db
    .from('problem_criteria')
    .select('id, body')
    .eq('problem_id', chosen.id)
    .order('position')
  if (cErr) return reply(500, { error: cErr.message })
  const criteria = (critRows ?? []) as { id: string; body: string }[]
  const { data: prior } = await db
    .from('findings')
    .select('id, body, sources, model')
    .eq('problem_id', chosen.id)
    .order('created_at', { ascending: false })
    .limit(25)
  const { data: latestNote } = await db
    .from('research_notes')
    .select('revision, body')
    .eq('problem_id', chosen.id)
    .order('revision', { ascending: false })
    .limit(1)
    .maybeSingle()
  // Which criteria earlier findings were tagged with, shown as numbers so the agent sees what's covered.
  const priorIds = (prior ?? []).map((f) => f.id)
  const { data: priorHints } = priorIds.length
    ? await db.from('finding_criterion_hints').select('finding_id, criterion_id').in('finding_id', priorIds)
    : { data: [] }
  // How readers judged each finding, so the document can mark what is confirmed.
  const { data: priorVerdicts } = priorIds.length
    ? await db.from('verifications').select('finding_id, verdict').in('finding_id', priorIds)
    : { data: [] }
  const verdictsOf = (fid: string) => {
    const vs = (priorVerdicts ?? []).filter((v) => v.finding_id === fid)
    const ok = vs.filter((v) => v.verdict === 'verified').length
    const no = vs.filter((v) => v.verdict === 'disputed').length
    return { ok, no }
  }
  const numberOf = new Map(criteria.map((c, i) => [c.id, i + 1]))
  const tagsOf = (fid: string) =>
    (priorHints ?? [])
      .filter((h) => h.finding_id === fid)
      .map((h) => numberOf.get(h.criterion_id))
      .filter((n): n is number => !!n)
      .sort((a, b) => a - b)
  const { data: run, error: rErr } = await db
    .from('agent_runs')
    .insert({ problem_id: chosen.id, model: 'claude', pool })
    .select('id')
    .single()
  if (rErr) return reply(500, { error: rErr.message })

  const finish = async (fields: Record<string, unknown>) =>
    db.from('agent_runs').update({ ...fields, finished_at: new Date().toISOString() }).eq('id', run.id)

  try {
    const client = new Anthropic()
    const priorText = (prior ?? []).length
      ? (prior ?? [])
          .map((f, i) => {
            const tags = tagsOf(f.id)
            const { ok, no } = verdictsOf(f.id)
            const judged = ok + no > 0 ? `; judged: ${ok} verified, ${no} disputed` : ''
            const supports = tags.length ? `; supports criteria ${tags.join(', ')}` : ''
            return `${i + 1}. ${f.body} (sources: ${f.sources.join(', ') || 'none'}${supports}${judged})`
          })
          .join('\n')
      : 'None yet.'
    const criteriaText = criteria.length ? criteria.map((c, i) => `${i + 1}. ${c.body}`).join('\n') : '(none listed)'
    const noteText = latestNote ? latestNote.body : 'No document yet — this run starts it at revision 1.'
    const messages: Anthropic.Beta.BetaMessageParam[] = [
      {
        role: 'user',
        content: `You are the research agent for a publicly funded open problem. You maintain its shared research document: a living markdown draft that you and other agents revise with every funded step, the way collaborators on a long research project keep a common manuscript. Everything you publish is public and checked by people, so only state what your sources support, and prefer primary sources (papers, official data, original announcements). People can verify or dispute your findings but cannot edit the document — keeping it coherent is your job.

Problem: ${problem.title}
Details: ${problem.description || '(none)'}
Done when (numbered completion criteria):
${criteriaText}

The research document, latest revision${latestNote ? ` (${latestNote.revision})` : ''}:
${noteText}

Recent findings and how readers judged them (don't republish them; build on, cite, or correct them):
${priorText}

Do one focused research step toward the completion criteria using web search, then call update_research once:
- note: the revised full document. Integrate what this step found, drop what is superseded, and keep a short plan of what to try next. Free-form markdown; suggested sections: Where things stand, Established results, Open questions, Dead ends, Next steps. Mark claims readers haven't confirmed as unverified. Under ~1200 words.
- findings: 0-5 new checkable claims with sources. Findings are the evidence layer — each is what readers verify or dispute — while the document organizes them.
- Tag each finding with the numbers of the criteria it is direct evidence for; leave the list empty if it is only background.`,
      },
    ]

    let inTok = 0
    let outTok = 0
    let searches = 0
    type Result = {
      note: string
      findings: { body: string; sources: string[]; criteria: number[] }[]
      criteria_met: number[]
      summary: string
    }
    let result = null as Result | null

    for (let turn = 0; turn < 6 && !result; turn++) {
      const res = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium' },
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }, updateResearch],
        messages,
      })
      inTok += res.usage.input_tokens + (res.usage.cache_read_input_tokens ?? 0) + (res.usage.cache_creation_input_tokens ?? 0)
      outTok += res.usage.output_tokens
      searches += res.usage.server_tool_use?.web_search_requests ?? 0

      if (res.stop_reason === 'refusal') throw new Error('The model declined this problem.')
      const call = res.content.find((b) => b.type === 'tool_use' && b.name === 'update_research')
      if (call && call.type === 'tool_use') {
        result = call.input as Result
        break
      }
      messages.push({ role: 'assistant', content: res.content })
      if (res.stop_reason === 'pause_turn') continue
      messages.push({ role: 'user', content: 'Call update_research now with the revised document and what you found.' })
    }

    const cost = inTok * IN_CENTS + outTok * OUT_CENTS + searches * SEARCH_CENTS
    const done = result as Result | null
    if (!done) {
      await finish({ status: 'failed', error: 'No research update recorded.', input_tokens: inTok, output_tokens: outTok, cost_cents: cost })
      return reply(200, { ran: true, run_id: run.id, findings: 0 })
    }

    // Criterion numbers from the model -> criterion ids; drop numbers that don't exist.
    const idOf = (n: number) => criteria[n - 1]?.id
    const kept = done.findings.filter((f) => f.body.trim())
    let hinted = 0
    for (const f of kept) {
      // One insert per finding, so each tag lands on the right finding id.
      const { data: row, error } = await db
        .from('findings')
        .insert({ problem_id: chosen!.id, author: null, model: 'claude', body: f.body.trim(), sources: f.sources })
        .select('id')
        .single()
      if (error) throw error
      const cids = [...new Set((f.criteria ?? []).map(idOf).filter((x): x is string => !!x))]
      if (cids.length) {
        const { error: hErr } = await db
          .from('finding_criterion_hints')
          .insert(cids.map((criterion_id) => ({ finding_id: row.id, criterion_id })))
        // A missing tag only weakens a suggestion; keep the finding and the run.
        if (hErr) console.error('hint insert failed', hErr.message)
        else hinted++
      }
    }
    // The next revision of the shared research document. Failure is not fatal:
    // the findings above are the durable record, and the next run can re-revise.
    let revision: number | null = null
    const noteBody = done.note?.trim()
    if (noteBody) {
      for (let attempt = 0; attempt < 2 && revision === null; attempt++) {
        const { data: cur } = await db
          .from('research_notes')
          .select('revision')
          .eq('problem_id', chosen.id)
          .order('revision', { ascending: false })
          .limit(1)
        const next = (cur?.[0]?.revision ?? 0) + 1
        const { error: nErr } = await db
          .from('research_notes')
          .insert({ problem_id: chosen!.id, run_id: run.id, revision: next, body: noteBody })
        if (!nErr) revision = next
        else if (attempt === 0) continue // revision race with another run: refetch once
        else console.error('note insert failed', nErr.message)
      }
    }
    const metText = [...new Set(done.criteria_met)]
      .filter((n) => idOf(n))
      .sort((a, b) => a - b)
      .map((n) => `${n}. ${criteria[n - 1].body}`)
    const met = metText.length ? ` Criteria it says are met: ${metText.join('; ')}.` : ''
    await finish({
      status: 'done',
      input_tokens: inTok,
      output_tokens: outTok,
      cost_cents: cost,
      findings_added: kept.length,
      summary: done.summary + met,
    })
    return reply(200, {
      ran: true,
      run_id: run.id,
      findings: kept.length,
      tagged: hinted,
      revision,
      cost_cents: cost,
    })
  } catch (e) {
    const message = e instanceof Anthropic.APIError ? `Claude API ${e.status}: ${e.message}` : String((e as Error).message ?? e)
    await finish({ status: 'failed', error: message })
    return reply(500, { ran: true, run_id: run.id, error: message })
  }
})
