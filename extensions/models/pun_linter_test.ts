import { assertEquals } from "jsr:@std/assert@1";
import { checkSubject, lintSubject, lintSubjects } from "./pun_linter.ts";

Deno.test("checkSubject passes a clean subject", () => {
  assertEquals(checkSubject("Fix login redirect"), []);
});

Deno.test("checkSubject flags length over 50", () => {
  assertEquals(checkSubject("Fix " + "x".repeat(50)), ["too-long"]);
});

Deno.test("checkSubject flags lowercase start", () => {
  assertEquals(checkSubject("fix login"), ["not-capitalized"]);
});

Deno.test("checkSubject flags trailing period", () => {
  assertEquals(checkSubject("Fix login."), ["trailing-period"]);
});

Deno.test("checkSubject flags non-imperative verbs", () => {
  assertEquals(checkSubject("Fixed login"), ["not-imperative"]);
  assertEquals(checkSubject("Adds login"), ["not-imperative"]);
  assertEquals(checkSubject("Fixing login"), ["not-imperative"]);
});

Deno.test("checkSubject accepts imperatives ending in s or ed-like words", () => {
  assertEquals(checkSubject("Process queue"), []);
  assertEquals(checkSubject("Bypass cache"), []);
  assertEquals(checkSubject("Embed ids"), []);
});

Deno.test("checkSubject reports several problems at once", () => {
  assertEquals(checkSubject("fixed it."), [
    "not-capitalized",
    "trailing-period",
    "not-imperative",
  ]);
});

Deno.test("lintSubject scores zero with no keywords", () => {
  const r = lintSubject("Fix login redirect");
  assertEquals(r.punScore, 0);
  assertEquals(r.suggestedPun, null);
});

Deno.test("lintSubject finds a pun keyword", () => {
  const r = lintSubject("Merge config files");
  assertEquals(r.punScore, 1);
  assertEquals(r.matches, ["merge"]);
  assertEquals(typeof r.suggestedPun, "string");
});

Deno.test("lintSubject matches whole words case-insensitively", () => {
  assertEquals(lintSubject("Add Branch cleanup").matches, ["branch"]);
  assertEquals(lintSubject("Fix debugger").matches, []);
  assertEquals(lintSubject("Fix bugs").matches, ["bug"]);
});

Deno.test("lintSubject scores more keywords higher, capped at 10", () => {
  assertEquals(lintSubject("Stash then rebase and push").punScore, 3);
  const many = lintSubject(
    "git merge branch push bug patch stash rebase commit",
  );
  assertEquals(many.punScore, 9);
  assertEquals(many.matches.length, 9);
});

Deno.test("lintSubjects handles a list and is pure", () => {
  const input = ["Fix bug", "fix thing."];
  const out = lintSubjects(input);
  assertEquals(out.length, 2);
  assertEquals(out[0].subject, "Fix bug");
  assertEquals(out[0].ok, true);
  assertEquals(out[1].ok, false);
  assertEquals(lintSubjects(input), out);
});
