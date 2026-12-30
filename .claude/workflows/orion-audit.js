export const meta = {
  name: 'orion-audit',
  description: 'Scan files on Opus 5.5 medium for one concern, verify findings by policy on Opus 5.5 max, report only verified ones as confirmed',
  whenToUse: 'Read-only audit of many files for one concern. Pass args {concern, files} with files listed by a command such as git ls-files; optional batchSize (1-20, default 6), votes (1, 3 or 5, default 1), and verify ("high" default: only high-severity findings; "all" for security or release audits; "none": scan only). Findings not verified are returned as unverified, never as confirmed.',
  phases: [
    { title: 'Scan', detail: 'orion-scanner on Opus 5.5 medium, read-only, one agent per file batch; orion-haiku-scanner on Haiku 5.5 max when it returns nothing' },
    { title: 'Verify', detail: 'orion-verifier on Opus 5.5 max, an independent refutation attempt for each finding the verify policy selects' },
  ],
}

const MAX_FINDINGS_PER_BATCH = 8

const FINDINGS = {
  type: 'object',
  required: ['findings'],
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        required: ['file', 'line', 'title', 'evidence', 'reason', 'severity'],
        properties: {
          file: { type: 'string' },
          line: { type: 'integer', minimum: 1 },
          title: { type: 'string' },
          evidence: { type: 'string' },
          reason: { type: 'string' },
          severity: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
      },
    },
  },
}

const VERDICT = {
  type: 'object',
  required: ['refuted', 'confidence', 'explanation'],
  properties: {
    refuted: { type: 'boolean' },
    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
    explanation: { type: 'string' },
  },
}

function clampInt(value, min, max, fallback) {
  return Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback
}

const input = args && typeof args === 'object' ? args : {}
const concern = typeof input.concern === 'string' ? input.concern.trim() : ''
const files = Array.isArray(input.files)
  ? [...new Set(input.files.filter(file => typeof file === 'string' && file.trim()).map(file => file.trim()))]
  : []
if (!concern) throw new Error('orion-audit needs args.concern: the one question every file is scanned for')
if (!files.length) throw new Error('orion-audit needs args.files: list them with a command such as git ls-files and pass the array')

const batchSize = clampInt(input.batchSize, 1, 20, 6)
const votes = [1, 3, 5].includes(input.votes) ? input.votes : 1
const verifyPolicy = ['all', 'high', 'none'].includes(input.verify) ? input.verify : 'high'
const selected = finding => verifyPolicy === 'all' || (verifyPolicy === 'high' && finding.severity === 'high')

const batches = []
for (let start = 0; start < files.length; start += batchSize) batches.push(files.slice(start, start + batchSize))
log(`Scanning ${files.length} files in ${batches.length} batches, verify=${verifyPolicy}, ${votes} verifier vote(s) per verified finding`)

function scanPrompt(batch) {
  return [
    `Concern: ${concern}`,
    '',
    'Scan only these files:',
    ...batch.map(file => `- ${file}`),
    '',
    `Report at most ${MAX_FINDINGS_PER_BATCH} findings, most important first. Use the exact repository-relative paths above.`,
  ].join('\n')
}

function verifyPrompt(finding) {
  return [
    `Concern: ${concern}`,
    '',
    'Try to refute this finding. Default to refuted=true when you cannot confirm it from the code.',
    `File: ${finding.file}`,
    `Line: ${finding.line}`,
    `Title: ${finding.title}`,
    `Claimed evidence: ${finding.evidence}`,
    `Claimed reason: ${finding.reason}`,
  ].join('\n')
}

// agent() returns null or throws when the model is unavailable, the API fails, the agent stalls, or it is stopped by hand.
// Only that missing result triggers the single fallback run; an empty findings list is a valid answer and stands.
const fallbackBatches = []
async function scan(batch, index) {
  const prompt = scanPrompt(batch)
  const label = `scan:${index + 1}/${batches.length}`
  let cause = 'no result'
  try {
    const result = await agent(prompt, { agentType: 'orion-scanner', phase: 'Scan', label, schema: FINDINGS })
    if (result) return result
  } catch (error) {
    cause = error && error.message ? error.message : String(error)
  }
  fallbackBatches.push(index + 1)
  log(`Batch ${index + 1}: orion-scanner returned nothing (${cause}); running orion-haiku-scanner`)
  return agent(prompt, { agentType: 'orion-haiku-scanner', phase: 'Scan', label: `${label}:fallback`, schema: FINDINGS })
}

async function verify(finding, tag) {
  if (!selected(finding)) return { ...finding, status: 'unverified', reason_unverified: 'outside verify policy', verdicts: [] }
  const ballots = await parallel(Array.from({ length: votes }, (_, vote) => () =>
    agent(verifyPrompt(finding), {
      agentType: 'orion-verifier',
      phase: 'Verify',
      label: votes > 1 ? `verify:${tag}#${vote + 1}` : `verify:${tag}`,
      schema: VERDICT,
    }),
  ))
  const cast = ballots.filter(Boolean)
  if (!cast.length) return { ...finding, status: 'unverified', reason_unverified: 'verifier returned no result', verdicts: [] }
  const upheld = cast.filter(ballot => !ballot.refuted).length
  return { ...finding, status: upheld * 2 > votes ? 'confirmed' : 'refuted', verdicts: cast }
}

const results = await pipeline(
  batches,
  (batch, _item, index) => scan(batch, index),
  (scanned, batch, index) => {
    if (!scanned) return null
    const inScope = scanned.findings.filter(finding => batch.includes(finding.file))
    const kept = inScope.slice(0, MAX_FINDINGS_PER_BATCH)
    const outOfScope = scanned.findings.length - inScope.length
    if (outOfScope) log(`Batch ${index + 1}: ignored ${outOfScope} findings outside its assigned files`)
    if (inScope.length > kept.length) log(`Batch ${index + 1}: dropped ${inScope.length - kept.length} findings over the cap of ${MAX_FINDINGS_PER_BATCH}`)
    return parallel(kept.map((finding, position) => () => verify(finding, `${index + 1}.${position + 1}`)))
  },
)

const unscanned = []
const findings = []
results.forEach((verified, index) => {
  if (!verified) unscanned.push(...batches[index])
  else findings.push(...verified.filter(Boolean))
})
if (unscanned.length) log(`${unscanned.length} files were not scanned because their batch failed; they are listed in unscanned`)

const confirmed = findings.filter(finding => finding.status === 'confirmed')
const unverified = findings.filter(finding => finding.status === 'unverified')
log(`${confirmed.length} confirmed, ${unverified.length} unverified, ${findings.length - confirmed.length - unverified.length} refuted`)

return {
  concern,
  verify: verifyPolicy,
  scannedFiles: files.length - unscanned.length,
  unscanned,
  fallbackBatches: fallbackBatches.sort((left, right) => left - right),
  confirmed: confirmed.map(({ verdicts, ...finding }) => ({ ...finding, verification: verdicts.map(verdict => verdict.explanation) })),
  unverified: unverified.map(({ verdicts: _verdicts, ...finding }) => finding),
  refutedCount: findings.length - confirmed.length - unverified.length,
}
