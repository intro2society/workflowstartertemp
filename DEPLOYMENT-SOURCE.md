# Cloudflare Worker routing and source status

Last verified: 2026-12-01. This file records read-only Cloudflare account inspection; no Worker configuration, secret, route, or deployment was changed.

## Verified routing

The Cloudflare zone `theintro2society.org` currently routes:

| Host/path | Worker |
| --- | --- |
| `theintro2society.org/*` | `intro2society` |
| `biz.theintro2society.org/*` | `intro2society` |
| `sci.theintro2society.org/*` | `intro2society` |
| `flux-api.theintro2society.org/*` | `intro2society` |
| `scraper.theintro2society.org/*` | `intro2society-service-hub` |
| Probate, blackboard, and `/__hub/*` paths | `intro2society-service-hub` |

The `workflowstartertemp` Worker is a separate script. Its `workers.dev` subdomain is enabled, but no custom-domain route for that script was found in the zone at the time of inspection. Therefore, the previous statement that `workflowstartertemp` directly served `biz.theintro2society.org` was incorrect.

## Separate Worker: `workflowstartertemp`

- Latest observed deployment: 2026-11-26
- Deployment ID: `a4706ce8-58a0-412f-98f0-96c548480f41`
- Active version: `7b93093a-1c7e-4bbd-9cb6-c3255f4db9b9`
- Traffic on that deployment: 100%
- Compatibility date: `2025-10-08`
- Bindings: `DEEPSEEK_API_KEY` (secret; value not read), `INTRO2SOCIETY_HUB` (service), `MY_WORKFLOW` (Workflow), and `WORKFLOW_STATUS` (Durable Object namespace)
- The uploaded script contains a code-review endpoint, workflow start/status/event endpoints, and a WebSocket status endpoint.

The tracked files in this repository still describe a React/Vite Workflows starter demo; they do not reproduce the deployed `workflowstartertemp` script. This repository is not a safe deployment source for that Worker.

## Main website Worker: `intro2society`

Cloudflare currently routes the main website, `biz`, `sci`, and `flux-api` hosts to the `intro2society` Worker. Its current bindings include the `agent-starter` service, Workers AI, a rate limiter, `ChatAgent` Durable Objects, the `DEEPSEEK_API_KEY` secret, `FLUX_CF_KV`, `INTRO2SOCIETY_HUB`, a Workflow binding, and `WORKFLOW_STATUS`.

The deployed `intro2society` script contains the main website UI and AI image/chat/research/code-review functionality. Its AI Gateway configuration uses the Gateway ID `workflowstartertemp`; that is an AI Gateway identifier, not evidence that requests are routed to the separate Worker named `workflowstartertemp`.

The source repository/build relationship for the deployed `intro2society` script has not yet been verified. Do not assume that the `agents-starter` or `workflowstartertemp` repository can safely reproduce or replace it.

## Security observations

The deployed `workflowstartertemp` script includes:
- same-origin checks when an Origin header is present
- per-IP rate limits for code review, workflow writes, and WebSocket connections
- JSON content-type and payload validation
- a 30,000-character code-review input cap
- sanitized upstream error responses
- approval-event payload validation

One remaining hardening gap: request-size checks rely partly on `Content-Length`. A missing or invalid header can bypass the early length check, and the request body is parsed before a streaming byte limit is enforced. This observation applies to the retrieved `workflowstartertemp` script; the `intro2society` Worker must be inspected independently before assuming the same or different behavior.

## Required source-control follow-up

1. Establish the authoritative source and build process for the deployed `intro2society` Worker.
2. Reconcile the separately deployed `workflowstartertemp` code with maintainable source, or confirm that the separate Worker is intentionally retained.
3. Add bounded streaming JSON readers and tests for missing, malformed, and oversized `Content-Length` headers before changing either live Worker.
4. Build and test in an isolated preview/local environment.
5. Compare the preview behavior and bindings with the live application before requesting production approval.

Until these steps are complete, treat this repository as a starter-template copy. Do not use its `npm run deploy` command against either production Worker.
