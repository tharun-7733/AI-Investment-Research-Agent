# Demonstration result

## Summary
Implemented a small FastAPI-compatible ParcelFox client from the supplied contract. It validates response pages, paginates with repeated-cursor and page-count guards, retries only safe GET network failures/429/5xx responses within a fixed attempt count, respects a bounded numeric `Retry-After`, and injects the HTTP transport for tests. This is a demonstration against the user's fictional `.example` contract; it does not contact a live service. The test code below is an example deliverable and has not been executed in a ParcelFox project.

## Actual deliverable

```python
# app/integrations/parcelfox.py
import asyncio
import random
from typing import Any

import httpx
from pydantic import BaseModel, ValidationError

BASE_URL = "https://api.parcelfox.example/v1/shipments"
MAX_PAGES = 100
MAX_ATTEMPTS = 3
MAX_RETRY_AFTER_SECONDS = 5.0


class Shipment(BaseModel):
    id: str
    status: str


class ShipmentPage(BaseModel):
    items: list[Shipment]
    next_cursor: str | None


class ParcelFoxError(RuntimeError):
    """Safe, user-facing integration error; never includes auth headers."""


class ParcelFoxClient:
    def __init__(self, token: str | None, http: httpx.AsyncClient):
        if not token:
            raise ValueError("PARCELFOX_API_TOKEN is required")
        self._token = token
        self._http = http

    async def _get_page(self, params: dict[str, Any]) -> httpx.Response:
        for attempt in range(MAX_ATTEMPTS):
            try:
                response = await self._http.get(
                    BASE_URL,
                    params=params,
                    headers={"Authorization": f"Bearer {self._token}"},
                )
            except (httpx.TimeoutException, httpx.NetworkError) as exc:
                if attempt + 1 == MAX_ATTEMPTS:
                    raise ParcelFoxError("ParcelFox request failed after bounded retries") from exc
                await asyncio.sleep(min(0.25 * (2**attempt) + random.uniform(0, 0.1), 2.0))
                continue

            retryable = response.status_code == 429 or 500 <= response.status_code <= 599
            if not retryable or attempt + 1 == MAX_ATTEMPTS:
                return response
            retry_after = response.headers.get("Retry-After")
            try:
                delay = min(max(float(retry_after), 0.0), MAX_RETRY_AFTER_SECONDS)
            except (TypeError, ValueError):
                delay = min(0.25 * (2**attempt) + random.uniform(0, 0.1), 2.0)
            await asyncio.sleep(delay)
        raise AssertionError("unreachable")

    async def list_shipments(self, status: str | None = None) -> list[Shipment]:
        cursor: str | None = None
        seen: set[str] = set()
        results: list[Shipment] = []

        for _page_number in range(MAX_PAGES):
            params: dict[str, Any] = {"limit": 100}
            if status is not None:
                params["status"] = status
            if cursor is not None:
                params["cursor"] = cursor

            response = await self._get_page(params)
            if response.is_error:
                # Status and provider request ID are useful; response body and
                # headers are omitted because they may contain sensitive data.
                request_id = response.headers.get("x-request-id")
                suffix = f" (request {request_id})" if request_id else ""
                raise ParcelFoxError(f"ParcelFox returned HTTP {response.status_code}{suffix}")
            try:
                page = ShipmentPage.model_validate(response.json())
            except (ValueError, ValidationError) as exc:
                raise ParcelFoxError("ParcelFox returned invalid shipment JSON") from exc

            results.extend(page.items)
            cursor = page.next_cursor
            if cursor is None:
                return results
            if cursor in seen:
                raise ParcelFoxError("ParcelFox repeated a pagination cursor")
            seen.add(cursor)

        raise ParcelFoxError(f"ParcelFox pagination exceeded {MAX_PAGES} pages")
```

```python
# tests/test_parcelfox.py — pytest + pytest-asyncio + httpx
import httpx
import pytest

from app.integrations.parcelfox import ParcelFoxClient, ParcelFoxError

@pytest.mark.asyncio
async def test_follows_cursor_until_terminal_page():
    calls = []
    def handler(request):
        calls.append(request)
        if request.url.params.get("cursor") is None:
            return httpx.Response(200, json={"items": [{"id": "s1", "status": "sent"}], "next_cursor": "c2"})
        return httpx.Response(200, json={"items": [{"id": "s2", "status": "sent"}], "next_cursor": None})
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as http:
        items = await ParcelFoxClient("test-token", http).list_shipments()
    assert [item.id for item in items] == ["s1", "s2"]
    assert len(calls) == 2

@pytest.mark.asyncio
async def test_retries_429_then_returns_page(monkeypatch):
    sleeps = []
    async def fake_sleep(seconds): sleeps.append(seconds)
    monkeypatch.setattr("app.integrations.parcelfox.asyncio.sleep", fake_sleep)
    responses = iter([
        httpx.Response(429, headers={"Retry-After": "2"}),
        httpx.Response(200, json={"items": [], "next_cursor": None}),
    ])
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda req: next(responses))) as http:
        assert await ParcelFoxClient("test-token", http).list_shipments() == []
    assert sleeps == [2.0]

@pytest.mark.asyncio
async def test_missing_token_fails_before_network():
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda req: pytest.fail("unexpected request"))) as http:
        with pytest.raises(ValueError, match="PARCELFOX_API_TOKEN is required"):
            ParcelFoxClient(None, http)

@pytest.mark.asyncio
async def test_invalid_json_shape_is_protocol_error():
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda req: httpx.Response(200, json={"items": "not-a-list"}))) as http:
        with pytest.raises(ParcelFoxError, match="invalid shipment JSON"):
            await ParcelFoxClient("test-token", http).list_shipments()
```

A route can inject this client from the service's existing application-scoped `httpx.AsyncClient`, translating `ParcelFoxError` into the existing API error response. Configure `PARCELFOX_API_TOKEN` through the project's secret provider; never place a real token in source or logs.

## Important decisions and edge cases
- The endpoint, bearer header, limit, schema, 429 behavior, and GET retry safety all came from the request, not guesswork.
- Retry attempts are capped at three. `Retry-After` numeric seconds are capped at five seconds; date-form values fall back to bounded exponential backoff. 4xx other than 429 are returned immediately.
- Empty `items` is a valid empty result. Malformed JSON/schema, repeated cursor, final non-success response, and excessive page count are errors.
- The client receives an HTTP client, so unit tests can use `MockTransport` and application code can own timeout/pool lifecycle. The host should configure explicit connect/read timeouts on that shared client.
- One contract ambiguity remains: provider docs only state `Retry-After` may be seconds here. If it can also be HTTP-date format, add documented parsing before production.

## Validation and next steps
The cases above cover normal multi-page retrieval, a retryable 429, missing credentials, and invalid response schema. Additional focused cases should cover 401/403 without retry, repeated cursor, page cap, exhausted 429/5xx attempts, network timeout, and `Retry-After` capping. These examples were authored but not run in a project environment; no execution or compatibility claim is made. Next, wire the client to the repository's existing lifespan/config/error handling, run the mocked tests and relevant type/lint checks, and confirm timeout values against service latency requirements.
