# Permissions declaration

| Permission | Required? | Scope and reason |
|---|---|---|
| Read Files | Yes | Read project guidance, manifests, nearby client/config code, supplied API docs, and relevant tests to preserve conventions and establish contract. Limit reads to the task's repository and user-provided materials. |
| Write Files | Yes, for implementation requests | Modify only files needed for the requested integration and focused tests. No writes are needed for advice-only requests. |
| Terminal / Shell | Optional, task-dependent | Run repository checks or inspect local files when requested/appropriate. No destructive commands are part of the workflow. |
| Browser | Optional | Read provider's official documentation if user-supplied contract is incomplete and browser access is available. |
| Network Access | Optional | Only for live documentation or an explicitly requested sandbox integration check. Tests should use mocked transports by default; no production API calls are required. |
| Environment Variables | Optional, never read for discovery | Implementation may reference the names of configured secrets. Read a credential only if the user explicitly asks for an authorized live test and the environment exposes it; never print or persist values. |

## Services and accounts
None required by the skill. A target API may require an account or credential to deploy or perform authorized live checks; that is specific to the user's integration and should be configured through their existing secret manager.
