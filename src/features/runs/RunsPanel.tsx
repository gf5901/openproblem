import { useEffect, useState } from "react";
import { HAS_AGENT, MIN_RUN_CENTS } from "../../lib/budget";
import { supabase } from "../../lib/supabase";
import type { AgentRun, BudgetRow, Pool } from "../../lib/types";
import {
  AuthorBadge,
  Card,
  EmptyState,
  ErrorMessage,
  Eyebrow,
  Loading,
  MODEL_LABEL,
  Prose,
  RunStatusBadge,
  Skeleton,
  SkeletonText,
  Stat,
  Time,
} from "../../components";

// Track 8 owns this folder.
const POOLS: Pool[] = ["any", "claude", "gpt", "gemini"];
const RUN_LIMIT = 50;

/** Two decimals, since runs cost cents. Numeric columns can arrive as strings. */
const usd = (cents: number | string) => {
  const c = Number(cents);
  if (c > 0 && c < 1) return "<$0.01";
  return `$${(c / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export function RunsPanel({ problemId }: { problemId: string }) {
  const [budget, setBudget] = useState<BudgetRow[] | null>(null);
  const [runs, setRuns] = useState<AgentRun[] | null>(null);
  const [revisions, setRevisions] = useState<Map<string, number>>(new Map());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setBudget(null);
    setRuns(null);
    setRevisions(new Map());
    setError(null);

    const loadBudget = () =>
      supabase
        .from("problem_budget")
        .select("*")
        .eq("problem_id", problemId)
        .then(({ data, error }) => {
          if (!live) return;
          if (error) setError(error.message);
          else setBudget(data as BudgetRow[]);
        });

    // A run arrives as "running", then is updated with its cost and result.
    const upsert = (run: AgentRun) =>
      setRuns((prev) => {
        const rest = (prev ?? []).filter((r) => r.id !== run.id);
        return [run, ...rest]
          .sort((a, b) => b.started_at.localeCompare(a.started_at))
          .slice(0, RUN_LIMIT);
      });

    // Which research revision each run wrote, so the list reads as a changelog.
    const loadNotes = () =>
      supabase
        .from("research_notes")
        .select("run_id, revision")
        .eq("problem_id", problemId)
        .then(({ data }) => {
          if (!live || !data) return;
          setRevisions(
            new Map(
              (data as { run_id: string | null; revision: number }[])
                .filter((n) => n.run_id)
                .map((n) => [n.run_id!, n.revision]),
            ),
          );
        });

    loadBudget();
    loadNotes();
    supabase
      .from("agent_runs")
      .select("*")
      .eq("problem_id", problemId)
      .order("started_at", { ascending: false })
      .limit(RUN_LIMIT)
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setError(error.message);
        else
          setRuns((prev) =>
            [...(prev ?? []), ...(data as AgentRun[])].reduce<AgentRun[]>(
              (acc, r) => {
                if (!acc.some((x) => x.id === r.id)) acc.push(r);
                return acc;
              },
              [],
            ),
          );
      });

    const filter = `problem_id=eq.${problemId}`;
    const channel = supabase
      .channel(`runs:${problemId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "agent_runs", filter },
        (payload) => {
          if (live) upsert(payload.new as AgentRun);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "agent_runs", filter },
        (payload) => {
          if (!live) return;
          upsert(payload.new as AgentRun);
          loadBudget(); // a finished run changes what is spent
        },
      )
      // Pledges change what is pledged and funded.
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pledges", filter },
        () => {
          if (live) loadBudget();
        },
      )
      // A finished run may have written a research revision.
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "research_notes", filter },
        () => {
          if (live) loadNotes();
        },
      )
      .subscribe();
    return () => {
      live = false;
      supabase.removeChannel(channel);
    };
  }, [problemId]);

  const rows = POOLS.map(
    (pool) =>
      budget?.find((b) => b.pool === pool) ?? {
        problem_id: problemId,
        pool,
        funded_cents: 0,
        pledged_cents: 0,
        spent_cents: 0,
      },
  ).map((b) => {
    const funded = Number(b.funded_cents);
    const pledged = Number(b.pledged_cents);
    const spent = Number(b.spent_cents);
    return {
      pool: b.pool,
      funded,
      pledged,
      spent,
      left: Math.max(0, funded - spent),
    };
  });
  const shown = rows.filter((r) => r.pledged > 0 || r.spent > 0);
  const total = rows.reduce(
    (t, r) => ({
      funded: t.funded + r.funded,
      pledged: t.pledged + r.pledged,
      spent: t.spent + r.spent,
    }),
    { funded: 0, pledged: 0, spent: 0 },
  );
  const spendable = rows
    .filter((r) => HAS_AGENT[r.pool])
    .reduce((s, r) => s + r.left, 0);
  const runCount = runs?.length ?? 0;
  // "$0.42 per published finding": done runs only, over the runs loaded (newest 50).
  const doneRuns = (runs ?? []).filter((r) => r.status === "done");
  const doneCost = doneRuns.reduce((s, r) => s + Number(r.cost_cents), 0);
  const doneFindings = doneRuns.reduce((s, r) => s + r.findings_added, 0);
  const perFinding = doneFindings > 0 ? doneCost / doneFindings : null;

  let status: string | null = null;
  if (budget && total.pledged > 0) {
    if (total.funded === 0)
      status =
        "No pledge is paid yet, so no agent has run. Agents spend paid money only.";
    else if (spendable < MIN_RUN_CENTS)
      status =
        total.spent > 0
          ? "Agents have spent this problem's paid budget. They start again when more is paid."
          : "The paid money here is for models that have no agent yet, so nothing can run.";
  }

  // The headline needs both answers: it never shows "$0.00 spent" or "0 runs" before they are in.
  const loading = (budget === null || runs === null) && !error;

  return (
    <Card
      variant="panel"
      as="section"
      aria-labelledby="runs-heading"
      aria-busy={loading}
    >
      <Eyebrow id="runs-heading">Agent spend</Eyebrow>
      <Stat
        value={loading ? <Skeleton width="2.8em" /> : usd(total.spent)}
        label={
          loading ? (
            <Skeleton width="15em" />
          ) : (
            `spent of ${usd(total.funded)} paid · ${runCount === RUN_LIMIT ? `${RUN_LIMIT}+` : runCount} ${runCount === 1 ? "run" : "runs"}${perFinding !== null ? ` · ${usd(perFinding)} per published finding` : ""}`
          )
        }
      />

      {error && <ErrorMessage>Couldn't load agent spend: {error}</ErrorMessage>}

      {budget === null && !error && (
        <p className="muted" aria-hidden="true">
          <Skeleton width="70%" />
        </p>
      )}
      {budget &&
        (shown.length === 0 ? (
          <p className="muted">
            No money pledged yet. Agents start once a pledge is paid.
          </p>
        ) : (
          <div className="budget-table-wrap">
            <table className="budget-table">
              <caption className="ui-sr-only">Money per model pool</caption>
              <thead>
                <tr>
                  <th scope="col">Pool</th>
                  <th scope="col">Pledged</th>
                  <th scope="col">Paid</th>
                  <th scope="col">Spent</th>
                  <th scope="col">Left</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.pool}>
                    <th scope="row">
                      {MODEL_LABEL[r.pool]}
                      {!HAS_AGENT[r.pool] && (
                        <span className="budget-note">
                          No agent for this model yet
                        </span>
                      )}
                    </th>
                    <td>{usd(r.pledged)}</td>
                    <td>{usd(r.funded)}</td>
                    <td>{usd(r.spent)}</td>
                    <td>{usd(r.left)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {status && (
        <p className="budget-status" role="status">
          {status}
        </p>
      )}

      <h3 className="runs-title">Runs</h3>
      {runs === null && !error && <RunsSkeleton />}
      {runs?.length === 0 && (
        <EmptyState>No agent has run on this problem yet.</EmptyState>
      )}
      {runs && runs.length > 0 && (
        <ol className="runs-list" aria-label="Agent runs, newest first">
          {runs.map((r) => (
            <li key={r.id} className="run-item">
              <div className="finding-meta">
                <span className="run-badges">
                  <AuthorBadge model={r.model} />
                  <RunStatusBadge status={r.status} />
                </span>
                <Time className="finding-timestamp" value={r.started_at} />
              </div>
              <div className="problem-meta">
                {usd(r.cost_cents)} from {MODEL_LABEL[r.pool]} ·{" "}
                {r.findings_added}{" "}
                {r.findings_added === 1 ? "finding" : "findings"} ·{" "}
                {(r.input_tokens + r.output_tokens).toLocaleString()} tokens
                {revisions.get(r.id) ? ` · research rev ${revisions.get(r.id)}` : ""}
              </div>
              {r.summary && <RunSummary text={r.summary} />}
              {r.status === "failed" && (
                <p className="run-error">
                  {r.error
                    ? `Failed: ${r.error}`
                    : "Failed without an error message."}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="panel-footnote">
        Agents spend paid money only. A Claude run uses the Claude pool first,
        then Any.
      </p>
    </Card>
  );
}

/** Two runs' worth of placeholder, laid out like the real list. */
function RunsSkeleton() {
  return (
    <>
      <Loading quiet>Loading runs…</Loading>
      <ol className="runs-list runs-list--skeleton" aria-hidden="true">
        {[0, 1].map((i) => (
          <li key={i} className="run-item">
            <div className="finding-meta">
              <span className="run-badges">
                <Skeleton shape="pill" width={62} height={22} />
                <Skeleton shape="pill" width={52} height={22} />
              </span>
              <span className="finding-timestamp">
                <Skeleton width="5em" />
              </span>
            </div>
            <div className="problem-meta">
              <Skeleton width="62%" />
            </div>
            <Prose>
              <SkeletonText lines={2} />
            </Prose>
          </li>
        ))}
      </ol>
    </>
  );
}

// run-agent appends the model's own claim as " Criteria it says are met: a; b."
// It is a hint, never proof: only verified findings count toward solved (REQ-2).
const CLAIM = " Criteria it says are met: ";
function RunSummary({ text }: { text: string }) {
  const at = text.indexOf(CLAIM);
  if (at < 0) return <Prose>{text}</Prose>;
  return (
    <>
      <Prose>{text.slice(0, at)}</Prose>
      <p className="muted run-claim">
        The agent thinks these criteria are met: {text.slice(at + CLAIM.length).replace(/\.$/, "")}. That counts only
        once people verify its findings.
      </p>
    </>
  );
}
