# @reethikarr/pun-linter

Lint commit subject lines against the appsvc style rules and score how pun-friendly they are.

The lint logic is pure: no network calls, no file access, no credentials. Each run writes one `lint` resource containing a result per subject, a count of failing subjects and a total pun score.

## Setup

None. The model takes no global arguments and needs no vault, token or sign-in.

## Rules checked

| Problem code | Triggered when |
| --- | --- |
| `too-long` | The subject is longer than 50 characters. |
| `not-capitalized` | The first character is not an uppercase letter. |
| `trailing-period` | The subject ends with a period. |
| `not-imperative` | The first word ends in `ing`, `ed`, or a third-person `s` (not `ss`, `us`, `is`), unless it is on a built-in exception list (for example `embed`, `bring`, `focus`, `process`, `toggle`). |

## Pun keywords

A subject matches a keyword when it contains it as a whole word, optionally followed by `s` or `es`. The keywords are `git`, `merge`, `branch`, `push`, `bug`, `patch`, `stash`, `rebase` and `commit`. The suggested pun is the one for the first matching keyword in that list order.

## Methods

### lint

Check commit subjects against the style rules and suggest puns.

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `subjects` | array of strings | yes (at least 1) | Commit subject lines to check. |

Example:

```bash
swamp behavior run pun-linter lint --input 'subjects:json=["Merge branch cleanup","fixed the bug."]'
```

Output: one `lint` resource named `batch`, with this shape:

```json
{
  "results": [
    {
      "subject": "Merge branch cleanup",
      "length": 20,
      "ok": true,
      "problems": [],
      "punScore": 2,
      "matches": ["merge", "branch"],
      "suggestedPun": "Let's merge ahead, no conflict of interest."
    },
    {
      "subject": "fixed the bug.",
      "length": 14,
      "ok": false,
      "problems": ["not-capitalized", "trailing-period", "not-imperative"],
      "punScore": 1,
      "matches": ["bug"],
      "suggestedPun": "Bugs me that it took this long."
    }
  ],
  "failing": 1,
  "totalPunScore": 3
}
```

Field notes:

- `ok` is true when `problems` is empty.
- `punScore` is the number of matching keywords, capped at 10.
- `suggestedPun` is `null` when nothing matches.
- `failing` counts subjects where `ok` is false.
- `totalPunScore` is the sum of every `punScore`.

## Limits

- The imperative check is a heuristic on word endings. It can flag valid imperatives that end in `s`, `ed` or `ing`, and miss other non-imperative forms. Only the first word is examined.
- Only the first alphabetic run of the first word is used, so a prefix such as `feat:` is treated as the word.
- Only ASCII letters in the first word are considered for the imperative check.
- Pun keywords are English and fixed in the code. They cannot be configured per run.
- Results are kept for 7 days and the 10 most recent versions are retained.
- Public data only. No secrets, no sign-in.

## Troubleshooting

- **Validation error about `subjects`**: the list must contain at least one string. Pass valid JSON, for example `--input 'subjects:json=["Add tests"]'`.
- **A valid imperative is flagged `not-imperative`**: the first word ends in `s`, `ed` or `ing` and is not on the exception list. Reword the subject or treat the result as a false positive.
- **No pun suggested**: `matches` is empty, so `suggestedPun` is `null`. Only the keywords listed above count.
- **A run fails**: read the method summary with `swamp report get @swamp/method-summary --model pun-linter --json`.
