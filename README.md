# Cloudflare Workflows Starter Template

> **Verified production-routing warning (2026-12-01):** Cloudflare currently routes `biz.theintro2society.org/*` to the Worker named `intro2society`, not `workflowstartertemp`. The separate `workflowstartertemp` Worker has its `workers.dev` subdomain enabled, but no custom-domain route was found for it in the zone. Both deployed Workers have code that is not reproduced by this repository's starter-template files. Do not deploy this repository to either Worker until the source mapping has been reconciled and reviewed.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cloudflare/templates/tree/main/workflows-starter-template)

A real-time, interactive demonstration of [Cloudflare Workflows](https://developers.cloudflare.com/workflows) with live updates via WebSockets and Durable Objects. This template showcases durable multi-step workflows with time-based delays, event-driven pauses, and real-time status visualization.

## Getting Started

### Installation

```bash
npm ci
```

### Development

```bash
npm run dev
```

Visit `http://localhost:5173` to see the interactive demo.

### Deployment

```bash
npm run deploy
```

**Important:** This deploy command targets the starter-template source, not the currently deployed `biz.theintro2society.org` application.

## Learn More

- [Cloudflare Workflows Documentation](https://developers.cloudflare.com/workflows)
- [Durable Objects Documentation](https://developers.cloudflare.com/durable-objects)
- [Workers Documentation](https://developers.cloudflare.com/workers)

See [DEPLOYMENT-SOURCE.md](./DEPLOYMENT-SOURCE.md) for the current production/source mismatch and the live Worker security controls.
