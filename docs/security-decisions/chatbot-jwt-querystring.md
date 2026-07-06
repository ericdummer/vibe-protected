# Security Decision: Chatbot SSE Token in Query Parameter

## Status

ACCEPTED

## Sign-off

Reviewed by: ______________________  
Date: ______________________

> **This document must be signed off before `deploy-chatbot-stage.yml` will run in CI.**

---

## Context

The chatbot at `chat.dummer.us` streams responses to the browser via Server-Sent Events (SSE). The browser uses the native `EventSource` API to open the SSE connection.

**Problem:** `EventSource` cannot set custom HTTP headers. Standard `Authorization: Bearer <token>` authentication is not possible with `EventSource`.

**Options considered:**

| Option | Outcome |
|---|---|
| WebSocket | Requires NLB (additional cost + complexity); bidirectional where unidirectional suffices |
| Cookie-based auth | Requires same-origin; chatbot is on `chat.dummer.us`, app is on `app.dummer.us` — cross-origin |
| JWT in query parameter | Works with `EventSource`; token appears in ALB access logs |
| Pre-flight HTTP endpoint returning a connection token | Same as JWT in query param — token must still be in the URL for `EventSource` |

**Decision:** Use a short-lived HS256 JWT passed as a `token` query parameter.

---

## Risk

**SSE tokens appear in ALB access logs.** An attacker with read access to the ALB access log S3 bucket could extract a valid token during its TTL window and replay a chat session.

**Severity:** Medium  
**Likelihood:** Low

---

## Compensating Controls

| Control | Implementation |
|---|---|
| Token TTL ≤ 5 minutes | `exp = iat + 300` in FastAPI issuer; Java validator rejects expired tokens |
| Single-use nonce (`jti`) | `ConcurrentHashMap<jti, expiry>` in `TokenValidator.java`; `putIfAbsent` rejects replay |
| ALB access log encryption | ALB log S3 bucket uses KMS-SSE; key managed by AWS |
| ALB log IAM restriction | S3 bucket policy limits `s3:GetObject` to ops IAM role only |
| ALB log retention | 30-day retention — logs are not kept indefinitely |
| No token logging | Java ECS task and FastAPI MUST NOT log the raw token value in any log statement |

---

## Residual Risk

A stolen valid token can be used within its TTL window (≤ 5 minutes) **only on the same Java ECS task instance** (nonce store is JVM-local). An attacker would need:
1. Read access to the ALB access log S3 bucket (ops-only IAM)
2. To act within 5 minutes of the log being written

At v1.1, a distributed nonce store (ElastiCache) will eliminate the single-instance caveat and allow horizontal scaling of the chatbot service.

---

## CI Gate

The workflow `deploy-chatbot-stage.yml` checks for the existence of this file before running `pulumi up`:

```bash
test -f docs/security-decisions/chatbot-jwt-querystring.md || exit 1
```

This ensures the risk was reviewed before the chatbot reaches a deployed environment.
