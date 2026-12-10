import { useState } from 'react'
import {
  AuthorBadge,
  UnverifiedBadge,
  Breakdown,
  Button,
  Card,
  Checklist,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorMessage,
  Eyebrow,
  Field,
  Legend,
  MODEL_LABEL,
  MoneyInput,
  modelColor,
  Notice,
  PageHeader,
  type PledgeModel,
  ProgressBar,
  Row,
  SegmentedBar,
  SegmentedControl,
  Sources,
  Stack,
  Stat,
  StatusBadge,
  ToggleButton,
  useToast,
} from '../../components'
import { useSignIn } from '../auth/signin-context'

const POOLS: [PledgeModel, number][] = [
  ['claude', 18000],
  ['gpt', 9000],
  ['gemini', 6000],
  ['any', 7000],
]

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
