---
name: reliable-api-integration
description: Plan, implement, and verify a production-minded integration with a third-party HTTP API in an existing codebase. Use when adding or repairing REST/JSON API clients, webhooks, pagination, retries, rate-limit handling, authentication wiring, or provider error handling. Adapt to the repository's language and framework; do not assume an API contract that has not been supplied or verified.
compatibility: Works with coding agents that support the Agent Skills SKILL.md format. Uses the repository's existing language and tools; network access is optional and only needed to inspect live documentation or contact a sandbox API.
metadata:
  version: "1.0.0"
  category: api-integration
---

# Reliable API Integration

Deliver a working, maintainable API integration in the user's repository. Make the smallest coherent change that covers the requested endpoint or workflow, its failure modes, and verification. Do not merely return advice when the user asked for implementation.

## Activation and boundaries

Activate for implementing or repairing outbound HTTP API clients, inbound webhooks, OAuth/API-key wiring, pagination, rate limits, retries, timeout behavior, JSON validation, and provider error translation. This skill applies across languages and frameworks.

Do not use it for a general API design discussion with no implementation request, database-only work, or browser automation unrelated to an API. Do not invent endpoints, auth scopes, request fields, response schemas, provider limits, or retry guarantees. If crucial contract facts are absent, inspect supplied documentation/repository evidence first; if still unavailable, ask for the missing contract detail before committing to it. Continue independent repository inspection meanwhile.

## Workflow

1. **Inspect the project.** Read project guidance (for example `AGENTS.md`), package/dependency manifests, nearby client code, configuration patterns, tests, and lint/type-check commands. Identify language, framework, async model, existing HTTP library, and established error conventions. Avoid touching unrelated files.
2. **Establish the contract.** Use the user's API docs, OpenAPI schema, examples, or existing code. If live research is needed and browser/network tools are available, prefer the provider's official documentation. Record the method, base URL, path, auth mechanism, headers, request/response shape, pagination, rate-limit semantics, and relevant error responses. Mark anything not verified as unknown. Never treat a plausible guess as a verified contract.
3. **Resolve uncertainty.** Ask a focused question when a missing fact changes correctness or security (such as authentication scheme, idempotency semantics, webhook signature algorithm, or pagination cursor). Do not block on optional polish. If the API's live docs cannot be accessed, explain that limitation and implement only what is supported by the provided contract.
4. **Design the narrow integration.** Reuse the project's HTTP client and configuration approach. Separate transport concerns from business logic where it fits existing architecture. Set explicit connect/read or total timeouts. Define typed input/output models or runtime validation when the stack supports them. Keep credentials in environment/configuration providers already used by the project; never print, commit, echo, or put secrets in examples. Do not introduce a new dependency if the existing stack can handle the task cleanly.
5. **Implement deliberate failure behavior.** Handle expected non-success statuses and malformed/unexpected payloads explicitly. Preserve useful provider status/request identifiers while redacting credentials and sensitive payload fields. Retry only transient failures (for example selected timeouts, 429, or documented 5xx responses) and only within a bounded attempt/time budget. Respect `Retry-After` when present. Use backoff with jitter if project conventions permit. Do not automatically retry non-idempotent operations unless the provider documents safe semantics or an idempotency key is used. Do not retry authentication, validation, or ordinary 4xx errors blindly.
6. **Cover the full exchange.** Implement pagination until the documented terminal condition, guarding against repeated cursors and unbounded page counts. For webhooks, verify signatures against the raw request bytes before parsing/acting, compare signatures safely, reject stale/replayed events when the provider supports timestamps or event IDs, and make processing idempotent. For streaming, preserve the provider's framing and cancellation/backpressure semantics rather than buffering without need.
7. **Verify.** Add or update focused tests using the project's existing test framework and mocked/fake HTTP transport. Cover the normal response, authentication/configuration failure, non-success response, malformed payload, timeout/retry policy, pagination or webhook behavior as relevant. Do not call a real paid/production API in tests. Run the relevant checks only when the user asked for testing or verification, or the repository workflow explicitly requires them. Report commands and outcomes accurately; distinguish checks not run from failures.
8. **Review the diff.** Inspect changed files for leaked secrets, accidental logging, unbounded loops/retries, broad exception swallowing, unrelated edits, missing cancellation handling, and mismatch with the confirmed contract. Correct issues before reporting.
9. **Report the result.** Summarize what changed, key contract evidence/assumptions, configuration keys by name only (never values), validation run and results, and any user action still required (such as supplying credentials or enabling a provider setting). Mention unresolved contract details clearly.

## Error handling and edge cases

- Missing credentials: fail clearly at configuration or request boundary without exposing values. Never silently fall back to an unauthenticated request.
- 401/403: surface auth/permission failure; do not retry automatically or suggest widening scopes without evidence.
- 404: distinguish provider resource absence from a wrong base URL/path where possible; don't silently return an empty result.
- 409: inspect provider semantics; do not treat as success unless the contract says so.
- 429: honor `Retry-After` if supplied; bound waiting and attempts. If the budget is exceeded, return a typed/actionable error.
- 5xx/network failure: bounded retries only for safe operations. Surface final failure context without secrets.
- Timeout/cancellation: set explicit limits and propagate caller cancellation. Do not convert cancellation into a retry.
- Invalid JSON/schema: return a clear protocol/decoding error. Avoid substituting fabricated defaults for required fields.
- Empty results: preserve valid empty data as distinct from transport failure.
- Pagination: handle empty pages, absent terminal cursor, duplicated cursor, provider page caps, and partial failure without silently claiming completeness.
- Webhooks: verify before side effects; handle duplicate delivery and out-of-order event policy according to contract. Never log raw secrets or full payment/personal data.
- Local verification without credentials: mock transport or inject a test transport. Do not require live credentials for unit tests.

## Quality gate

Before finishing, confirm all applicable points:

- [ ] Contract claims trace to supplied docs, official docs, or repository evidence; unknowns are labeled.
- [ ] Existing language, framework, dependency, configuration, and error patterns are respected.
- [ ] Timeout and cancellation behavior are explicit.
- [ ] Retry is bounded, status-aware, and safe for the operation's idempotency semantics.
- [ ] Pagination/webhook/stream behavior is complete where applicable.
- [ ] Responses are validated and failures are distinguishable from valid empty data.
- [ ] Secrets are never embedded, logged, or included in test fixtures.
- [ ] Focused checks were run when requested; outcomes are stated precisely.
- [ ] Diff contains only changes needed for the requested integration.

## Correct and incorrect use

**Correct:** “Implement this documented shipping API in our existing TypeScript service. Use the attached OpenAPI file, add cursor pagination and mocked tests, and keep credentials in the existing secret config.” Inspect project conventions, follow the supplied schema, implement, test with mocks, and report exact evidence.

**Incorrect:** “Integrate Acme Shipping” with no docs or endpoint details, followed by inventing `/v2/shipments`, bearer auth, fields, and retry behavior. Inspect first, then ask for the missing contract or clearly limit the work to verified repository facts.

**Correct:** “Our webhook handler accepts duplicate events.” Inspect signature/event docs and current code; verify raw-body signatures before processing and make event handling idempotent using documented event IDs.

**Incorrect:** Retrying every exception three times, logging request headers for debugging, or treating every 404/409 as success. These conceal defects and may leak credentials or duplicate side effects.
