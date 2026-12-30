export const meta = {
  name: 'orion-fix',
  description: 'Patch each item on Opus 5.5 medium in its own worktree, verify every patch independently on Opus 5.5 max, stop after two rounds without progress',
  whenToUse: 'Apply verified findings or make a failing gate pass. Pass args {gate, items?, maxRounds?}: gate is the command that decides success, items is [{id, problem, file?, evidence?}], maxRounds is 1-6 (default 4). Without items the gate runs once and its failures become the items. Never merges or pushes: the main session reviews and merges accepted branches.',
  phases: [
    { title: 'Check', detail: 'orion-verifier on Opus 5.5 max runs the gate and itemizes failures when no items are given' },
    { title: 'Patch', detail: 'orion-patcher on Opus 5.5 medium, one isolated git worktree per item; orion-haiku-patcher on Haiku 5.5 max when it returns nothing' },
    { title: 'Verify', detail: 'orion-verifier on Opus 5.5 max, independent diff review and gate rerun per patch' },
  ],
}

const NO_PROGRESS_LIMIT = 2
const MAX_ITEMS = 24

const ITEM = {
  type: 'object',
  required: ['id', 'problem'],
  properties: {
    id: { type: 'string' },
    problem: { type: 'string' },
    file: { type: 'string' },
    evidence: { type: 'string' },
  },
}

const CHECK = {
  type: 'object',
  required: ['exitCode', 'failures'],
  properties: {
    exitCode: { type: 'integer' },
    failures: { type: 'array', items: ITEM },
  },
}

const PATCH = {
  type: 'object',
  required: ['status', 'notes'],
  properties: {
    status: { type: 'string', enum: ['patched', 'blocked'] },
    branch: { type: 'string' },
    baseCommit: { type: 'string' },
    commit: { type: 'string' },
    worktreePath: { type: 'string' },
    filesChanged: { type: 'array', items: { type: 'string' } },
    gateExitCode: { type: 'integer' },
    notes: { type: 'string' },
  },
}

const REVIEW = {
  type: 'object',
  required: ['accepted', 'gateExitCode', 'objections', 'summary'],
  properties: {
    accepted: { type: 'boolean' },
    gateExitCode: { type: 'integer' },
    objections: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
}

function clampInt(value, min, max, fallback) {
  return Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback
}

function normalizeItems(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const items = []
  raw.forEach((entry, index) => {
    if (!entry || typeof entry.problem !== 'string' || !entry.problem.trim()) return
    let id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `item-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    items.push({
      id,
      problem: entry.problem.trim(),
      file: typeof entry.file === 'string' ? entry.file : undefined,
      evidence: typeof entry.evidence === 'string' ? entry.evidence : undefined,
    })
  })
  if (items.length > MAX_ITEMS) log(`Keeping the first ${MAX_ITEMS} of ${items.length} items; rerun with the rest`)
  return items.slice(0, MAX_ITEMS)
}

const input = args && typeof args === 'object' ? args : {}
const gate = typeof input.gate === 'string' ? input.gate.trim() : ''
if (!gate) throw new Error('orion-fix needs args.gate: the command that decides success, for example npm run typecheck')
const maxRounds = clampInt(input.maxRounds, 1, 6, 4)

let items = normalizeItems(input.items)
if (!items.length) {
  phase('Check')
  const check = await agent(
    [
      `Run this gate in the main checkout without changing anything: ${gate}`,
      'Report its exit code. When it fails, itemize the failures so each item can be fixed on its own: group errors that share one root cause, give each item a short stable id, and include the file and the error text as evidence.',
    ].join('\n'),
    { agentType: 'orion-verifier', phase: 'Check', label: 'check:gate', schema: CHECK },
  )
  if (!check) throw new Error('The gate check returned nothing; rerun the workflow or pass args.items')
  if (check.exitCode === 0) return { gate, status: 'complete', stopReason: 'already-passing', rounds: 0, accepted: [], escalated: [] }
  items = normalizeItems(check.failures)
  if (!items.length) throw new Error(`The gate exited ${check.exitCode} but no failures were itemized; pass args.items`)
}

function describe(item) {
  return [
    `Item ${item.id}: ${item.problem}`,
    item.file ? `File: ${item.file}` : '',
    item.evidence ? `Evidence: ${item.evidence}` : '',
  ].filter(Boolean)
}

function patchPrompt(entry) {
  const last = entry.attempts[entry.attempts.length - 1]
  const retry = last && last.patch && last.patch.status === 'patched' && last.patch.branch
    ? [
      '',
      `A previous attempt is on branch ${last.patch.branch}. Continue from it with git merge --ff-only ${last.patch.branch}.`,
      'The independent verifier rejected it for these reasons:',
      ...(last.review ? last.review.objections : ['the verifier returned no review']).map(reason => `- ${reason}`),
    ]
    : last
      ? ['', `A previous attempt did not produce a patch: ${last.patch ? last.patch.notes : 'the patch agent returned nothing'}`]
      : []
  return [...describe(entry.item), `Gate: ${gate}`, ...retry].join('\n')
}

// agent() returns null or throws when the model is unavailable, the API fails, the agent stalls, or it is stopped by hand.
// Only that missing result triggers the single fallback run. A `blocked` answer and a rejected patch are real results, so
// they stay with the primary patcher. Both authors face the same independent verifier.
async function patchItem(entry) {
  const prompt = patchPrompt(entry)
  const label = `patch:${entry.item.id}#${round}`
  let cause = 'no result'
  try {
    const patch = await agent(prompt, { agentType: 'orion-patcher', isolation: 'worktree', phase: 'Patch', label, schema: PATCH })
    if (patch) return { ...patch, author: 'orion-patcher' }
  } catch (error) {
    cause = error && error.message ? error.message : String(error)
  }
  log(`Item ${entry.item.id}: orion-patcher returned nothing (${cause}); running orion-haiku-patcher`)
  const fallback = await agent(prompt, { agentType: 'orion-haiku-patcher', isolation: 'worktree', phase: 'Patch', label: `${label}:fallback`, schema: PATCH })
  return fallback ? { ...fallback, author: 'orion-haiku-patcher' } : null
}

function reviewPrompt(entry, patch) {
  return [
    'Review this patch independently and try to reject it.',
    ...describe(entry.item),
    `Branch: ${patch.branch}`,
    `Base commit: ${patch.baseCommit}`,
    `Worktree path: ${patch.worktreePath}`,
    `Gate: ${gate}`,
    `Read the diff with git diff ${patch.baseCommit}..${patch.branch}, then run the gate from the worktree path and report its exit code.`,
  ].join('\n')
}

const entries = items.map(item => ({ item, attempts: [], accepted: null }))
let round = 0
let noProgress = 0

while (round < maxRounds && noProgress < NO_PROGRESS_LIMIT) {
  const pending = entries.filter(entry => !entry.accepted)
  if (!pending.length) break
  round += 1
  log(`Round ${round} of ${maxRounds}: ${pending.length} item(s) pending`)

  const outcomes = await pipeline(
    pending,
    entry => patchItem(entry),
    (patch, entry) => {
      if (!patch || patch.status !== 'patched' || !patch.branch || !patch.baseCommit || !patch.worktreePath) return { patch, review: null }
      return agent(reviewPrompt(entry, patch), {
        agentType: 'orion-verifier',
        phase: 'Verify',
        label: `verify:${entry.item.id}#${round}`,
        schema: REVIEW,
      }).then(review => ({ patch, review }))
    },
  )

  let progressed = 0
  pending.forEach((entry, index) => {
    const outcome = outcomes[index] || { patch: null, review: null }
    entry.attempts.push({ round, patch: outcome.patch, review: outcome.review })
    if (outcome.review && outcome.review.accepted && outcome.review.gateExitCode === 0) {
      entry.accepted = { round, patch: outcome.patch, review: outcome.review }
      progressed += 1
    }
  })
  noProgress = progressed ? 0 : noProgress + 1
  log(`Round ${round}: ${progressed} patch(es) accepted`)
}

const accepted = entries.filter(entry => entry.accepted)
const escalated = entries.filter(entry => !entry.accepted)
const stopReason = !escalated.length ? 'all-accepted' : noProgress >= NO_PROGRESS_LIMIT ? 'no-progress' : 'max-rounds'
if (escalated.length) log(`${escalated.length} item(s) escalated after ${round} round(s): ${stopReason}`)

return {
  gate,
  status: escalated.length ? 'escalated' : 'complete',
  stopReason,
  rounds: round,
  accepted: accepted.map(entry => ({
    id: entry.item.id,
    problem: entry.item.problem,
    author: entry.accepted.patch.author,
    branch: entry.accepted.patch.branch,
    baseCommit: entry.accepted.patch.baseCommit,
    commit: entry.accepted.patch.commit,
    worktreePath: entry.accepted.patch.worktreePath,
    filesChanged: entry.accepted.patch.filesChanged || [],
    review: entry.accepted.review.summary,
  })),
  escalated: escalated.map(entry => ({
    id: entry.item.id,
    problem: entry.item.problem,
    attempts: entry.attempts.map(attempt => ({
      round: attempt.round,
      patch: attempt.patch ? attempt.patch.status : 'no result',
      author: attempt.patch ? attempt.patch.author : undefined,
      branch: attempt.patch ? attempt.patch.branch : undefined,
      notes: attempt.patch ? attempt.patch.notes : undefined,
      objections: attempt.review ? attempt.review.objections : [],
    })),
  })),
  signOff: 'Nothing was merged or pushed. Review each accepted branch, ask orion-advisor for a read-only judgment, cherry-pick baseCommit..branch onto the working branch, rerun the gate once on the combined result, then remove the worktrees.',
}
