---
name: meridian-investment-research
description: Build, maintain, and troubleshoot the Meridian AI Investment Research Agent in this repository. Use when changing its Next.js interface or streaming API, LangGraph company research pipeline, financial and web data integrations, Supabase authentication or saved reports, scoring, or research report output.
compatibility: Requires a coding agent with repository file access. The project uses Next.js, TypeScript, LangGraph, Groq, Tavily, Alpha Vantage, and Supabase; provider credentials are needed only for live integrations.
metadata:
  version: "1.0.0"
  category: software-development
---

# Meridian Investment Research Agent

Maintain and extend Meridian, a full-stack first-pass company research application. The user supplies a company name; the system streams a LangGraph analysis and produces an INVEST, WATCH, or PASS research verdict with supporting evidence. Treat the result as research assistance, never personalized financial advice.

## Project map

- `src/app/api/research/route.ts`: Next.js research endpoint and server-sent event (SSE) stream.
- `src/components/ResearchUI.tsx` and `src/components/AgentTrace.tsx`: client research flow and live progress display.
- `src/components/IntelligenceReport.tsx`, `ResearchReport.tsx`, and score components: report presentation.
- `src/lib/types.ts`: shared TypeScript report and state types.
- `backend/graph.py`, `state.py`, `nodes/`: Python LangGraph pipeline, shared state, and research stages.
- `backend/tools/`: Tavily web search and Alpha Vantage financial data adapters.
- `src/lib/supabase/` and `src/middleware.ts`: Supabase clients and route/session handling.
- `README.md`, `backend/README.md`, and `docs/`: setup, architecture, examples, and design context.

Check the actual repository before editing: documentation or legacy paths may describe code that has since moved. Follow any `AGENTS.md` instructions and the current code patterns.

## Working procedure

1. Identify the requested user-visible behavior and trace its data path through the relevant UI, route, graph node, types, provider tool, and persistence layer.
2. Read adjacent implementation and project documentation before changing interfaces. Keep TypeScript and Python payloads aligned where data crosses the frontend/backend boundary.
3. Make the smallest cohesive change. Preserve the existing streaming event framing, graph state merge behavior, authentication checks, and per-user Supabase access controls unless the request explicitly changes them.
4. For external data, use existing adapters and environment configuration. Do not invent provider endpoints or response fields; establish them from repository evidence or official provider docs. Never expose API keys, session tokens, or service-role credentials in client code, logs, examples, or reports.
5. Handle missing, stale, malformed, and unavailable data explicitly. Distinguish sourced values from estimates, retain source/context when available, and never present estimated private-company financials as reported facts.
6. Keep investment conclusions explainable: preserve score dimensions and weights, surface material risks and uncertainty, and avoid converting a model output into a recommendation tailored to an individual's circumstances.
7. Update focused documentation when behavior or configuration changes. Run checks only when requested or required by repository instructions; report exactly what was and was not run.
8. Review the final diff for unrelated changes, broken event/type contracts, auth or tenant isolation regressions, leaked secrets, and unsupported financial claims.

## Project-specific contracts

- Research progress is streamed to the browser using SSE. Preserve valid `data:` event framing and completion/error behavior when changing the route or client reader.
- The research graph resolves company identity before parallel web and financial research, then combines evidence for competitive analysis, synthesis, decision, and report generation. Confirm current graph wiring before changing node order or dependencies.
- Scoring currently documents growth 25%, financial health 25%, moat 20%, sentiment 15%, and valuation 15%. Search for the canonical implementation before changing weights or verdict thresholds; keep UI explanations and backend calculations consistent.
- Public-company financials may come from Alpha Vantage. Private-company figures may be estimates; preserve an explicit estimate marker and uncertainty language end to end.
- Tavily-derived news and sentiment can be incomplete or time-sensitive. Include dates/source context where present and do not imply comprehensive coverage.
- Supabase reports must remain associated with the authenticated user and protected by the established row-level security model. Never bypass authorization for convenience.
- LLM output is untrusted input. Validate and parse structured output defensively; handle malformed or truncated JSON without silently fabricating a confident result.

## Verification guidance

Use the repository's existing scripts and environments rather than introducing a new toolchain. For a change, choose the narrowest applicable checks: frontend lint/type checks for UI or route changes, Python checks for backend changes, and focused tests for altered parsing, graph behavior, scoring, or API adapters. Prefer mocked provider calls; do not require paid/live API access for routine checks. Do not claim a check passed unless it was actually run.

## Completion report

Summarize the changed behavior and affected areas, any configuration names or user setup needed (never values), checks actually run and their outcomes, and unresolved provider or data limitations. State clearly that generated verdicts are informational research outputs, not financial advice, when describing user-facing investment analysis.
