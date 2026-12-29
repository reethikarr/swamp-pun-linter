# @reethikarr/pun-linter

Lint commit subject lines for style problems and score the pun opportunities. Pure function, no network. Method: lint.

## Methods

- `lint`: checks each subject for 50 characters or fewer, a capital letter, imperative mood and no trailing period. It also suggests a pun for words like merge, branch and bug.

## Example

```bash
swamp behavior run pun-linter lint --input 'subjects:json=["Merge branch cleanup"]'
```

## Limits

- Public data only. No secrets, no sign-in.
