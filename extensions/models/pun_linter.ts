import { z } from "npm:zod@4";

// Lints commit subjects against the appsvc rules (<=50 chars, capitalized,
// imperative, no trailing period) and scores how pun-friendly they are.
// Everything except `extension` is a pure function.

/** Map of lowercase keyword to the pun suggested when a subject contains it. */
export const PUNS: Record<string, string> = {
  git: "Git it? Got it.",
  merge: "Let's merge ahead, no conflict of interest.",
  branch: "Branching out to new ideas.",
  push: "Push comes to shove, ship it.",
  bug: "Bugs me that it took this long.",
  patch: "Patch things up, good as new.",
  stash: "Stash away, no one will be the wiser.",
  rebase: "Rebase to the occasion.",
  commit: "Commit to the bit.",
};

const MAX_SUBJECT = 50;
const MAX_SCORE = 10;

// Words that look past-tense, gerund or third-person but are imperative.
const IMPERATIVE_OK = new Set([
  "embed",
  "speed",
  "feed",
  "need",
  "seed",
  "bleed",
  "proceed",
  "succeed",
  "exceed",
  "shed",
  "bring",
  "ring",
  "swing",
  "string",
  "spring",
  "sing",
  "cling",
  "sling",
  "wring",
  "focus",
  "bypass",
  "process",
  "pass",
  "access",
  "address",
  "dismiss",
  "miss",
  "press",
  "cross",
  "toggle",
]);

/**
 * Check one subject against the style rules.
 * @param subject Commit subject line.
 * @returns Problem codes: too-long, not-capitalized, trailing-period, not-imperative.
 */
export function checkSubject(subject: string): string[] {
  const problems: string[] = [];
  if (subject.length > MAX_SUBJECT) problems.push("too-long");
  if (!/^\p{Lu}/u.test(subject)) problems.push("not-capitalized");
  if (subject.trimEnd().endsWith(".")) problems.push("trailing-period");
  const first = (subject.trim().split(/\s+/)[0] ?? "").toLowerCase()
    .replace(/[^a-z]/g, "");
  if (first && !IMPERATIVE_OK.has(first)) {
    const gerund = first.endsWith("ing");
    const past = first.endsWith("ed");
    const thirdPerson = first.endsWith("s") && !/(ss|us|is)$/.test(first);
    if (gerund || past || thirdPerson) problems.push("not-imperative");
  }
  return problems;
}

/** Lint one subject: rule problems plus matching pun keywords and score. */
export function lintSubject(subject: string) {
  const lower = subject.toLowerCase();
  const matches = Object.keys(PUNS).filter((kw) =>
    new RegExp(`\\b${kw}(e?s)?\\b`).test(lower)
  );
  const problems = checkSubject(subject);
  return {
    subject,
    length: subject.length,
    ok: problems.length === 0,
    problems,
    punScore: Math.min(matches.length, MAX_SCORE),
    matches,
    suggestedPun: matches.length ? PUNS[matches[0]] : null,
  };
}

/** Lint many subjects, preserving input order. */
export function lintSubjects(subjects: string[]) {
  return subjects.map(lintSubject);
}

type Context = {
  writeResource: (
    spec: string,
    name: string,
    data: Record<string, unknown>,
  ) => Promise<unknown>;
};

/** Swamp model definition for `@reethikarr/pun-linter`: one `lint` method and `lint` resource. */
export const model = {
  type: "@reethikarr/pun-linter",
  version: "2026.12.29.1",
  globalArguments: z.object({}),
  resources: {
    /** Resource spec holding the batch of lint results. */
    lint: {
      description: "Subject-line rule problems and pun opportunities",
      schema: z.object({
        results: z.array(z.object({
          subject: z.string(),
          length: z.number(),
          ok: z.boolean(),
          problems: z.array(z.string()),
          punScore: z.number(),
          matches: z.array(z.string()),
          suggestedPun: z.string().nullable(),
        })),
        failing: z.number(),
        totalPunScore: z.number(),
      }),
      lifetime: "7d",
      garbageCollection: 10,
    },
  },
  methods: {
    /** Lint commit subjects and write the results as the `lint` resource. */
    lint: {
      description:
        "Check commit subjects against the style rules and suggest puns",
      arguments: z.object({
        subjects: z.array(z.string()).min(1).describe(
          "Commit subject lines",
        ),
      }),
      execute: async (args: { subjects: string[] }, ctx: Context) => {
        const results = lintSubjects(args.subjects);
        const handle = await ctx.writeResource("lint", "batch", {
          results,
          failing: results.filter((r) => !r.ok).length,
          totalPunScore: results.reduce((n, r) => n + r.punScore, 0),
        });
        return { dataHandles: [handle] };
      },
    },
  },
};
