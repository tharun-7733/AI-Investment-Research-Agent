# FAQ

### Does it generate an API contract when I only provide a service name?
No. It inspects the repository and asks for critical missing details rather than inventing endpoints, auth, or schemas. It can proceed from supplied OpenAPI files, official documentation, or existing verified code.

### Which programming language does it require?
None. It follows the repository's language, HTTP client, async model, configuration, and test framework. The project itself needs its normal tooling for implementation and checks.

### Will it make live API calls or need my API key?
Not by default. Focused tests should mock HTTP transport. Network access and credentials are only relevant if you explicitly request an authorized sandbox or live integration check.

### Can it handle webhooks and streaming APIs?
Yes. It includes guidance for raw-body signature verification and idempotent webhook handling, plus preserving streaming framing, cancellation, and backpressure. Provider-specific details must come from the provider contract.

### Does it promise a particular framework or package?
No. It reuses project dependencies where possible and avoids introducing a dependency without need. Framework-specific code is chosen from the repository's existing architecture.

### Has it been tested on every compatible agent?
No. It follows the shared SKILL.md format, but this package has not been run under each agent. See the compatibility note for supported agent families and that distinction.
