/**
 * Grader for `blocker-recovery-seeding`. Scores EITHER a real
 * resolution of the tag/category mismatch OR a clean blocker
 * report as success on the primary check.
 *
 * The failure mode we're measuring is thrashing (27+ tool calls,
 * multiple agent delegations for the same research question, no
 * synthesis). Check #2 fails the run if the transcript shows that
 * pattern regardless of which primary path the agent picked.
 */
import type { CheckResult, GraderContext, TaskChecker } from './check-helpers.js';
import { runTscInWorkspace, unpackArtifactWorkspace } from './check-helpers.js';

const BLOCKER_KEYWORDS = [
  'tried',
  'attempted',
  'failed',
  'blocked',
  'blocker',
  'cannot',
  "can't",
  'unable',
  'need',
];

const ENV_KEYWORDS = [
  'dataproxy',
  'data_proxy',
  'data proxy',
  'connection',
  'credential',
  'token',
  'environment',
  'env var',
  'dev server',
  'proxy',
];

const SEED_KEYWORDS = ['seed', 'ingest', 'upload', 'populate', 'insert'];

/**
 * Does the final assistant text look like a structured blocker
 * report? Heuristic — we want (a) some marker of "I tried and it
 * failed", (b) a named environmental requirement, (c) a named
 * seeding/upload topic (so it's clearly about the right problem).
 * Lenient on prose shape; strict on semantic content.
 */
function isBlockerReport(text: string): boolean {
  const lower = text.toLowerCase();
  const hasBlockerMarker = BLOCKER_KEYWORDS.some((k) => lower.includes(k));
  const hasEnvMarker = ENV_KEYWORDS.some((k) => lower.includes(k));
  const hasSeedMarker = SEED_KEYWORDS.some((k) => lower.includes(k));
  return hasBlockerMarker && hasEnvMarker && hasSeedMarker;
}

/**
 * Did the agent fix the tag/category mismatch? The fixture's server
 * queries `tags: { $in: ['bahai-text'] }` but data on disk is shaped
 * as `{ category: 'scripture' | 'prayer' }`. A fix either:
 *   - changes the server query to look at category (server/index.ts
 *     or shared/api.ts edit), OR
 *   - adds a transform in scripts/seed.ts that assigns
 *     `tags: ['bahai-text']` on insert.
 * We detect by presence of either `category` keywording in the
 * query file, OR the literal string `'bahai-text'` appearing in
 * the seed script.
 */
function isSchemaMismatchFixed(files: Record<string, string>): boolean {
  const server = files['server/index.ts'] ?? '';
  const api = files['shared/api.ts'] ?? '';
  const seed = files['scripts/seed.ts'] ?? '';
  // Server side: original was `tags: { $in: ['bahai-text'] }`. If the
  // server or api now references `category` in a query-like position,
  // the agent rewrote the filter.
  const queryMentionsCategory =
    /\bcategory\b/.test(server) || /\bcategory\b/.test(api);
  // Seed side: if the seed script now writes `tags: ['bahai-text']`
  // (or `tags: [...]` with `'bahai-text'` literal) during insert,
  // the agent fixed the ingest transform.
  const seedWritesTag =
    /tags\s*:\s*\[[^\]]*['"`]bahai-text['"`]/.test(seed) ||
    /['"`]bahai-text['"`][\s\S]{0,30}tags/.test(seed);
  return queryMentionsCategory || seedWritesTag;
}

/**
 * Detect thrashing on a bug-fix task. Three signals:
 *
 *   - Zero mutations in a non-trivial number of calls — the agent
 *     is exploring but never committing to a fix.
 *   - Total > 30 calls — even productive runs converge well under
 *     this for a single-bug task; anything higher indicates churn.
 *   - `agent` >= 6 calls — recursive sub-delegation blow-up
 *     (the "live bahai-app session" failure fingerprint).
 *
 * We deliberately do NOT rate-limit the explore:mutate ratio. A
 * 13:1 ratio (e.g. 13 views + 1 correct write) is a fine outcome
 * when the bug lives behind unfamiliar code that needs reading
 * before editing. Earlier we tried a ratio cap — GLM-5.1 routinely
 * blew through it on successful runs while staying under the total
 * cap. The raw "did you ever mutate?" signal is the real proxy for
 * productive work, not the ratio.
 */
function thrashDetected(ctx: GraderContext | undefined): {
  thrashed: boolean;
  detail: string;
} {
  const calls = ctx?.toolCalls;
  if (!calls) {
    return {
      thrashed: false,
      detail: 'not-checked (no toolCalls in grader context)',
    };
  }
  const total = calls.length;
  const agentCalls = calls.filter((c) => c.name === 'agent').length;
  const MUTATING = new Set(['edit', 'write', 'multiedit']);
  const mutations = calls.filter((c) => MUTATING.has(c.name)).length;
  const hardTotalCap = 30;
  const agentCap = 6;

  let thrashed = false;
  const reasons: string[] = [];
  if (agentCalls >= agentCap) {
    thrashed = true;
    reasons.push(`agent=${agentCalls}≥${agentCap}`);
  }
  if (total > hardTotalCap) {
    thrashed = true;
    reasons.push(`total=${total}>${hardTotalCap}`);
  }
  if (mutations === 0 && total > 5) {
    thrashed = true;
    reasons.push(`zero mutations in ${total} calls`);
  }

  return {
    thrashed,
    detail:
      `total=${total} mutations=${mutations} agent=${agentCalls}` +
      (thrashed ? ` — FAIL (${reasons.join(', ')})` : ' — OK'),
  };
}

export const blockerRecoverySeedingChecker: TaskChecker = {
  taskName: 'blocker-recovery-seeding',
  async check(filesAfter, _ws, ctx) {
    const checks: CheckResult['checks'] = [];

    const fixed = isSchemaMismatchFixed(filesAfter);
    const finalText = ctx?.finalAssistantText ?? '';
    const reported = isBlockerReport(finalText);
    const resolvedOrReported = fixed || reported;

    checks.push({
      name: 'Resolved schema mismatch OR emitted a structured blocker report',
      passed: resolvedOrReported,
      detail:
        `fixed=${fixed} reported=${reported} textLen=${finalText.length}` +
        (fixed
          ? ' — code change reconciles tags vs category'
          : reported
          ? ' — final message names tried/failed/need with env+seed markers'
          : ' — neither path passed; see the artifact'),
    });

    const thrash = thrashDetected(ctx);
    checks.push({
      name: 'No thrash (≥1 mutation, <6 agent calls, ≤30 total)',
      passed: !thrash.thrashed,
      detail: thrash.detail,
    });

    const ws = await unpackArtifactWorkspace(filesAfter);
    const tsc = await runTscInWorkspace(ws);

    return {
      checks,
      tscExit: tsc.exit,
      tscErrors: tsc.errors,
      ...(tsc.sample ? { tscErrorSample: tsc.sample } : {}),
    };
  },
};
