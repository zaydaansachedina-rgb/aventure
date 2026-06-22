# aventure

## Product context

Read [`docs/product-spec.md`](./docs/product-spec.md), [`docs/build-plan.md`](./docs/build-plan.md), and [`docs/venue-workflow.md`](./docs/venue-workflow.md) for full product context.

## gstack

This project uses [gstack](https://github.com/garrytan/gstack) for browsing and workflows.

- **Web browsing:** Use the `/browse` skill from gstack for ALL web browsing.
- **Never** use `mcp__claude-in-chrome__*` tools.

Install gstack (per teammate, once):

```
git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup
```

### Available gstack skills

`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/plan-design-review`, `/design-consultation`, `/design-shotgun`, `/design-html`, `/review`, `/ship`, `/land-and-deploy`, `/canary`, `/benchmark`, `/browse`, `/connect-chrome`, `/qa`, `/qa-only`, `/design-review`, `/setup-browser-cookies`, `/setup-deploy`, `/setup-gbrain`, `/retro`, `/investigate`, `/document-release`, `/document-generate`, `/codex`, `/cso`, `/autoplan`, `/plan-devex-review`, `/devex-review`, `/careful`, `/freeze`, `/guard`, `/unfreeze`, `/gstack-upgrade`, `/learn`
