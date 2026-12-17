# Agensi submission package

## Installation
Copy `skill-source/` into the skills directory recognized by your agent. The folder name `reliable-api-integration` must remain aligned with the `name` in `SKILL.md`. Exact install paths differ by agent.

## Invocation
Ask your coding agent to implement or repair a third-party HTTP API integration, for example: “Add cursor pagination to our existing API client using the supplied OpenAPI schema, with mocked tests.” The skill activates for concrete implementation work involving API clients, webhooks, retries, pagination, rate limits, authentication wiring, or provider error handling.

## Workflow
The skill inspects repository conventions, establishes the contract from supplied or official evidence, asks about correctness-critical unknowns, implements a narrow change, handles failures safely, verifies with mocked transports, reviews the diff, and reports evidence and limitations.

## Limitations
It does not replace provider docs, invent missing contract details, require credentials, guarantee agent-specific tool behavior, or claim live-service validation. Skill instructions guide an agent; the result still depends on agent capabilities, repository access, and the quality of the supplied API contract.

## Example
“Use `docs/payments.yaml` to implement the refund endpoint in the existing Kotlin service. Preserve its error model, use the configured secret provider, and add mocked tests for success, 401, timeout, and malformed JSON. Do not call production.”
