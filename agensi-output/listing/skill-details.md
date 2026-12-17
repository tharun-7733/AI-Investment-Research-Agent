# Agensi listing details

## Skill Name
Reliable API Integration

## Summary
Build and verify resilient third-party API integrations in your existing codebase, with contract-grounded auth, timeouts, safe retries, pagination, validation, webhook handling, and focused tests.

## Full Description
Reliable API Integration turns a concrete API task into a maintainable change in the project's existing language and framework. It first inspects repository conventions and establishes the API contract from supplied or official documentation. It then implements the narrowest complete integration, keeping credentials in the project's configuration system and treating timeouts, rate limits, pagination, malformed responses, cancellation, and provider errors deliberately.

The workflow avoids guessed endpoints and schemas, blanket retries, leaked secrets, and tests that call paid production services. It guides the coding agent to use mocked transports, run relevant checks when requested, inspect the final diff, and report evidence and remaining unknowns.

Works for outbound REST/JSON clients, webhooks, and streaming integrations across common backend and full-stack languages. It adapts to the repository rather than requiring a particular framework or new dependency.

## Value Proposition
Go from API documentation to a codebase-native integration with failure behavior and validation considered from the start. The skill makes contract evidence, safe retry policy, secret handling, and testability part of the implementation workflow.

## Problems Solved
- API clients that assume undocumented request or response details.
- Integrations with missing timeouts, unsafe retries, or ignored rate limits.
- Pagination that silently truncates or loops forever.
- Webhook handlers that parse or act before verifying signatures.
- Tests coupled to live services or real credentials.
- Error paths that leak secrets or conflate valid empty results with failures.

## Main Capabilities
- Repository and API contract inspection.
- Client implementation using existing project conventions.
- Explicit configuration and secret-safe diagnostics.
- Bounded, idempotency-aware retry and `Retry-After` handling.
- Typed/runtime response validation, pagination, webhook verification, and streaming guidance.
- Mock-based validation and clear reporting of evidence, assumptions, and checks.

## Example Use Cases
- Add a paginated REST client to an existing FastAPI or TypeScript service.
- Harden an existing API call against timeouts, 429 responses, and malformed JSON.
- Implement a signed webhook endpoint with duplicate-event protection.
- Replace live API tests with deterministic mocked transport tests.

## Categories
- APIs & Backend
- Testing & Debugging
- Code Quality & Review

## Tags
api-integration, rest-api, http-client, retries, pagination, webhooks, api-testing, backend

## Use Cases
- Implement a documented third-party REST API in an existing service.
- Add safe rate-limit and transient-error behavior to an HTTP client.
- Implement cursor pagination with termination safeguards.
- Verify a webhook and handle duplicate deliveries.
- Add deterministic mocked tests without production credentials.
