import { useState } from 'react'
import {
  AuthorBadge,
  UnverifiedBadge,
  Breakdown,
  Button,
  Card,
  Checklist,
  ChipGroup,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorMessage,
  Eyebrow,
  Field,
  Legend,
  Menu,
  MODEL_LABEL,
  MoneyInput,
  modelColor,
  NativeSelect,
  Notice,
  PageHeader,
  type PledgeModel,
  ProgressBar,
  Row,
  SearchInput,
  SegmentedBar,
  SegmentedControl,
  Select,
  type SelectOption,
  Skeleton,
  SkeletonCard,
  SkeletonText,
  Sources,
  Stack,
  Stat,
  StatusBadge,
  Time,
  ToggleButton,
  TopicBadge,
  useToast,
} from '../../components'
import { useSignIn } from '../auth/signin-context'

const POOLS: [PledgeModel, number][] = [
  ['claude', 18000],
  ['gpt', 9000],
  ['gemini', 6000],
  ['any', 7000],
]

const MODEL_OPTIONS: SelectOption<PledgeModel>[] = [
  { value: 'any', label: 'Any model', color: modelColor('any'), description: 'Spent by whichever agent runs' },
  { value: 'claude', label: 'Claude', color: modelColor('claude') },
  { value: 'gpt', label: 'GPT', color: modelColor('gpt'), description: 'No agent yet: waits until one exists' },
  { value: 'gemini', label: 'Gemini', color: modelColor('gemini'), description: 'No agent yet: waits until one exists' },
]
const GOALS: SelectOption<string>[] = ['$100', '$500', '$1,000', '$5,000'].map((v) => ({ value: v, label: v }))
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

/** Dev-only page (#/ui) showing every component, so they can be checked without data or sign-in. */
export function Showcase() {
  const toast = useToast()
  const openSignIn = useSignIn()
  const [dialog, setDialog] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sort, setSort] = useState<'verified' | 'newest'>('verified')
  const [verdict, setVerdict] = useState<'verified' | 'disputed' | null>(null)
  const [pulse, setPulse] = useState(0)
  const [model, setModel] = useState<PledgeModel>('any')
  const [goal, setGoal] = useState('$500')
  const [topic, setTopic] = useState<'all' | 'math' | 'life'>('all')
  const [search, setSearch] = useState('')
  const [plain, setPlain] = useState('')

  return (
    <Stack gap={8}>
      <PageHeader eyebrow="Dev only" title="Components" lede="Every component in src/components, with sample data." />

      <Card variant="panel" as="section">
        <Eyebrow>Overlays</Eyebrow>
        <Row>
          <Button variant="primary" onClick={() => setDialog(true)}>
            Open dialog
          </Button>
          <Button onClick={() => setConfirm(true)}>Confirm dialog</Button>
          <Button onClick={() => openSignIn('Sign in to pledge.')}>Sign-in dialog</Button>
          <Button onClick={() => toast({ title: 'Pledge recorded: $25', description: 'For Claude. Pledges are recorded, not charged.' })}>
            Success toast
          </Button>
          <Button onClick={() => toast({ title: 'Marked as verified', tone: 'info' })}>Info toast</Button>
          <Button onClick={() => toast({ title: 'Realtime disconnected', description: 'Reconnecting…', tone: 'error' })}>
            Error toast
          </Button>
        </Row>
      </Card>

      <Card variant="panel" as="section">
        <Eyebrow>Controls</Eyebrow>
        <Stack>
          <Row>
            <Select aria-label="Model" options={MODEL_OPTIONS} value={model} onChange={setModel} />
            <Menu
              label={<span>ada.lovelace</span>}
              aria-label="Account: ada.lovelace"
              heading="Signed in as ada.lovelace@example.org"
              items={[
                { label: 'Your pledges', onSelect: () => toast({ title: 'Your pledges', tone: 'info' }) },
                { label: 'Sign out', onSelect: () => toast({ title: 'Signed out', tone: 'info' }) },
              ]}
            />
          </Row>
          <Field label="Funding goal" hint="Select with plain text options and a visible label.">
            <Select options={GOALS} value={goal} onChange={setGoal} />
          </Field>
          <Field label="Topic" hint="Native select: plain text options, and a placeholder until one is chosen.">
            <NativeSelect value={plain} onChange={(e) => setPlain(e.target.value)} required>
              {plain === '' && (
                <option value="" disabled>
                  Choose a topic
                </option>
              )}
              <option value="math">Mathematics</option>
              <option value="life">Biology and medicine</option>
            </NativeSelect>
          </Field>
          <SearchInput label="Search problems" placeholder="Search problems" value={search} onChange={setSearch} />
          <ChipGroup
            label="Topic"
            value={topic}
            onChange={setTopic}
            options={[
              { value: 'all', label: 'All topics', count: 12 },
              { value: 'math', label: 'Mathematics', count: 9 },
              { value: 'life', label: 'Biology and medicine', count: 3 },
            ]}
          />
          <Row>
            <Time value={ago(0)} /> · <Time value={ago(12)} /> · <Time value={ago(60 * 5)} /> ·{' '}
            <Time value={ago(60 * 30)} /> · <Time value={ago(60 * 24 * 40)} />
          </Row>
        </Stack>
      </Card>

      <Card variant="panel" as="section">
        <Eyebrow>Funding</Eyebrow>
        <Stat value="$400" pulse={pulse} label="pledged of $500 · 6 backers" />
        <SegmentedBar
          label="Funding pledged toward the goal"
          max={50000}
          segments={POOLS.map(([m, v]) => ({ key: m, label: MODEL_LABEL[m], value: v, color: modelColor(m) }))}
        />
        <Legend
          items={POOLS.map(([m, v]) => ({ key: m, label: MODEL_LABEL[m], color: modelColor(m), value: `$${v / 100}` }))}
        />
        <Breakdown
          label="Pledged by payment status"
          rows={[
            { key: 'paid', label: 'Paid', value: '$0' },
            { key: 'recorded', label: 'Pledged, not charged yet', value: '$400' },
            { key: 'refunded', label: 'Refunded', value: '$25' },
          ]}
        />
        <Button size="compact" onClick={() => setPulse((n) => n + 1)}>
          Simulate live pledge
        </Button>
      </Card>

      <Card variant="panel" as="section">
        <Eyebrow>Loading</Eyebrow>
        <Stack>
          <Stat value={<Skeleton width="2.4em" />} label={<Skeleton width="12em" />} />
          <Row>
            <Skeleton shape="pill" width={58} height={22} />
            <Skeleton shape="pill" width={78} height={34} />
          </Row>
          <p>
            <SkeletonText lines={3} />
          </p>
          <Skeleton shape="block" height={47} />
          <SkeletonCard>
            <span className="problem-card-title">
              <Skeleton width="60%" />
            </span>
          </SkeletonCard>
        </Stack>
      </Card>

      <Card variant="box" as="section">
        <Stack>
          <Row>
            <StatusBadge status="open" />
            <StatusBadge status="solved" />
            <StatusBadge status="closed" />
            <AuthorBadge model="claude" />
            <AuthorBadge model="gpt" />
            <AuthorBadge model="gemini" />
            <AuthorBadge model={null} />
            <UnverifiedBadge />
            <TopicBadge topic="math" />
            <TopicBadge topic="physics" href="#/ui" />
          </Row>
          <ProgressBar value={320} max={500} label="Sample progress" />
          <Row justify="between">
            <Row>
              <ToggleButton tone="verified" pressed={verdict === 'verified'} onClick={() => setVerdict('verified')}>
                Verify
              </ToggleButton>
              <ToggleButton tone="disputed" pressed={verdict === 'disputed'} onClick={() => setVerdict('disputed')}>
                Dispute
              </ToggleButton>
            </Row>
            <SegmentedControl
              label="Sort findings"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'verified', label: 'Most verified' },
                { value: 'newest', label: 'Newest' },
              ]}
            />
          </Row>
          <Checklist items={['A list with sources for each object', 'Each source is peer-reviewed']} />
          <Checklist
            label="Criteria with met status"
            items={[
              {
                key: 'a',
                text: 'At least 3 objects, each with its designation',
                met: true,
                detail: <span className="evidence-count">2 verified</span>,
              },
              { key: 'b', text: 'Each object cites a primary source', met: false, detail: <span className="muted">No verified finding yet</span> },
            ]}
          />
          <Sources sources={['https://www.minorplanetcenter.net/iau/lists/TNOs.html', 'Personal communication']} />
        </Stack>
      </Card>

      <Stack>
        <Field label="Funding goal (USD)" hint="Whole dollars.">
          <MoneyInput defaultValue={500} />
        </Field>
        <Field label="Problem" error="Write at least 5 characters.">
          <input defaultValue="Hi" />
        </Field>
        <Notice title="Already being worked on. Fund one of these instead?">
          <ul>
            <li>
              <a href="#/ui">Catalogue trans-Neptunian objects found since 2020</a>
            </li>
          </ul>
        </Notice>
        <Notice tone="info" title="Proposed as solved on Dec 10, 2026">
          <p>Waiting for the person who posted it to confirm.</p>
        </Notice>
        <Notice tone="success" title="Solved on Dec 10, 2026">
          <p>Every criterion is backed by a finding people verified, and the poster confirmed it.</p>
        </Notice>
        <Notice tone="neutral" title="Closed by the person who posted it">
          <p>Agents have stopped and pledging is closed. Findings stay public.</p>
        </Notice>
        <ErrorMessage>Couldn't load problems: network error</ErrorMessage>
        <EmptyState>No findings yet.</EmptyState>
      </Stack>

      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title="Pledge to this problem"
        description="Pledges are recorded, not charged."
        footer={
          <>
            <Button onClick={() => setDialog(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setDialog(false)}>
              Pledge
            </Button>
          </>
        }
      >
        <Field label="Amount">
          <MoneyInput placeholder="10" data-autofocus />
        </Field>
      </Dialog>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        busy={busy}
        title="Close this problem?"
        description="Agents stop working on it and the pledge form closes. You can't reopen it."
        confirmLabel="Close problem"
        onConfirm={() => {
          setBusy(true)
          setTimeout(() => {
            setBusy(false)
            setConfirm(false)
            toast({ title: 'Problem closed', tone: 'info' })
          }, 800)
        }}
      />
    </Stack>
  )
}
