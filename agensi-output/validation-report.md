# Validation report

Date: 2026-11-09

## Research and verified requirements

- The official Agent Skills spec requires a directory containing `SKILL.md`, YAML frontmatter, required `name` and `description`, name syntax/length constraints, and the name matching the skill directory. Optional `references/`, `scripts/`, and `assets/` are valid; this skill needs none.
- Agensi's packaging guide states a website ZIP limit of 50 MB, up to 1,000 files, and supports a single skill when one `SKILL.md` is present. It accepts `SKILL.md` at any depth; this archive uses the matching root folder `reliable-api-integration/`.
- Agensi's category listing includes APIs & Backend and Testing & Debugging. The marketplace also contains an API authentication/access design skill; this submission differentiates itself by implementing API clients and failure behavior in an existing codebase, not producing only an auth contract.
- Agensi's published materials list details such as name, summary, description, demo, compatibility, pricing, categories, tags, use cases, permissions, FAQ, and media for submission. This package includes the corresponding content, with a separate logo asset.
- Agensi states submissions undergo automated security scanning and human review. No submission was made.
- Verified source links: [Agent Skills specification](https://agentskills.io/specification), [Agensi package guide](https://www.agensi.io/docs/packaging), [Agensi categories and marketplace](https://www.agensi.io/skills), [Agensi creator quickstart](https://www.agensi.io/docs/creator-quickstart), [Agensi API auth skill example](https://www.agensi.io/skills/api-auth-and-access-contract-design).

## Package and structure checks

| Check | Result |
|---|---|
| YAML frontmatter parsed by Ruby's standard YAML library | PASS |
| Required `name` and `description` present and valid | PASS |
| Name syntax, 64-character maximum, and skill-directory match | PASS (`reliable-api-integration`) |
| Skill body has clear triggers, workflow, edge handling, quality checks, and good/bad examples | PASS by content review |
| Referenced local files resolve | PASS (no external skill file references) |
| Source contains requested SKILL.md and README | PASS |
| ZIP opens with Python standard library; expected `reliable-api-integration/SKILL.md` exists | PASS |
| ZIP size | PASS (under 50 MB; see actual file for exact size) |
| Logo dimensions | PASS (512 × 512 PNG) |
| Credential-like token/private-key/personal-path scan | PASS (no matches in output directory) |
| Listing documents present | PASS (7 requested markdown files, plus package README and this report) |

## Scenario-based skill review

These are instruction-level scenarios reviewed against the skill's workflow, not runs performed by a coding-agent runtime.

| Scenario | Expected behavior | Review |
|---|---|---|
| Normal: supplied OpenAPI contract, existing TypeScript client, requested pagination and tests | Inspect project patterns; follow contract; implement client and mocked tests; report checks | PASS: explicitly instructed |
| Missing input: provider named but no endpoint/auth/schema | Inspect repo and official docs if available, ask only for correctness-critical missing details; don't invent | PASS: explicitly instructed |
| Invalid input: API response contradicts supplied schema or malformed JSON | Treat as protocol/validation error; avoid fabricated defaults; preserve evidence | PASS: explicitly instructed |
| Complex: cursor repeats or webhook redelivery occurs | Guard repeated cursor/page bounds; verify signature before effects and make processing idempotent per provider contract | PASS: addressed in workflow and edge cases |
| Failure: 429, timeouts, 401, 5xx, caller cancellation | Bound retries, honor bounded Retry-After, avoid auth retries, propagate cancellation | PASS: explicit policy in skill |
| Agent compatibility | Plain SKILL.md instructions; no vendor-specific tools or unsupported format extensions | PASS by format inspection; not executed in each agent |

## Demo status and limits

The demonstration uses a fictional `.example` API contract supplied inside the demo request. The demo result includes a complete client and mocked pytest scenarios, but that sample code was not run in a target repository. The package does not claim runtime compatibility testing across coding agents, live API validation, or approval by Agensi. The Marketplace security scan and human review remain pending until the owner submits it.

## Assumptions kept explicit

- `Reliable API Integration` is the listing title; the standard skill identifier remains lowercase kebab-case.
- Free is recommended initially to gather usage feedback; this is strategic advice, not verified conversion or sales data.
- Permissions are stated as minimum requirements for the skill's workflow; individual coding-agent tools may label these differently.
