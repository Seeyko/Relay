<div align="center">

<a href="https://github.com/Seeyko/relay">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <img src="assets/banner-light.png" alt="relay, the agent-first social media scheduler" width="100%">
  </picture>
</a>

<br><br>

[![CI](https://github.com/Seeyko/relay/actions/workflows/ci.yml/badge.svg)](https://github.com/Seeyko/relay/actions/workflows/ci.yml)
[![Go version](https://img.shields.io/github/go-mod/go-version/Seeyko/relay?color=FF5A1F)](go.mod)
[![License: MIT](https://img.shields.io/badge/license-MIT-FF5A1F)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP-FF5A1F)](docs/MCP.md)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-FF5A1F)](CONTRIBUTING.md)

**Give your AI agent the keys to your social accounts, and keep the last word.**

[Quick start](#quick-start) · [Connectors](#connectors) · [Use it from an agent](#use-it-from-an-agent) · [Documentation](#documentation) · [Contributing](CONTRIBUTING.md)

</div>

---

Relay is a **headless, agent-first social media scheduler**. You, or your AI agent, drive it through an
[MCP](https://modelcontextprotocol.io) server or a REST API: write a post once, and Relay publishes it on time to
every network. It is one static Go binary and one SQLite file, about 11 MB of RAM at idle. A lightweight, self-hosted
alternative to tools like Postiz or Buffer.

| | |
| --- | --- |
| **One binary** | A static Go binary and a SQLite file. No Redis, no Postgres, no queue to run. |
| **Agent-first** | Every feature is an MCP tool and a REST route. Agents connect with OAuth, no token to copy. |
| **Human in the loop** | Drafts-only keys for sub-agents, pre-flight validation, and a dashboard that shows each post as it will look, to approve it or not. |
| **Your keys** | You create your own developer apps on each network. Relay never ships with shared API keys, and stores credentials encrypted (AES-256-GCM). |

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/fanout-dark.png">
    <img src="assets/fanout-light.png" alt="One post leaves relay and fans out to YouTube, Instagram, X, LinkedIn, Facebook, Threads, TikTok and any website" width="100%">
  </picture>
  <sub>One post in, every network out.</sub>
</div>

## Features

- **Schedule and publish** posts and threads on several accounts at once, with images and videos. Built-in
  scheduler, automatic retries on temporary errors, and a resume that sends only the missing parts of a thread. A
  publish interrupted by a restart is resumed from the network status when the network id was saved, otherwise
  marked `failed` instead of being sent twice.
- **Organizations and team**: one instance for several brands or apps, each with as many accounts per network as
  needed. Invite members by email with a role (`owner`, `admin`, `editor`, `viewer`); they see only their organizations.
- **Analytics agents can act on**: metric snapshots over time (growth curves at 1h / 24h / 7d), follower growth,
  metrics normalized across networks, comparisons with the previous period or year, breakdowns by network, hour,
  weekday, format or hashtag, and read-only SQL.
- **Comments**: read and reply from the same tools.
- **Drafts and approval**: pre-flight validation (character limits, media rules) and a drafts-only API key, so a
  sub-agent can prepare everything and a human approves.
- **A dashboard to judge and approve**: calendar, drafts and a full-page preview of every post at `/ui/`, with
  passkey sign-in. Every slide at once, the post in a phone that swipes like the real app, every text ready to copy,
  and one button to approve.
- **Connect accounts with each network's own sign-in**, and reconnect in one click when a token expires.
- **History import**: build a "my content" archive of an account, with each post's images and video covers.
- **Any website as a channel**: a small open protocol to drive a site's blog (drafts, publish, translations,
  taxonomy, media), the [Relay Site Protocol v2](docs/SITE_PROTOCOL.md).
- **Signed webhooks** (`post.scheduled`, `post.published`, `post.failed`, `comment.new`, `feedback.new`, `feedback.updated`).
- **Agent feedback loop**: when a user asks for something Relay cannot do, the agent files it with
  `submit_feedback`; maintainer agents read open feedback and open pull requests.
- **A task queue for a local browser agent**, for networks without a usable API.

## Connectors

| Provider | Publish | Metrics | Comments |
| --- | --- | --- | --- |
| `x` | text, threads, images, videos | public + impressions | read + reply |
| `linkedin-page` | text, link, images, video, documents, swipeable carousels | impressions, clicks, likes, comments, shares, followers | read + reply |
| `facebook` | text, link, photos, video, Reels | reactions, comments, shares | read + reply |
| `instagram` | image, carousel, Reels, trial Reels, stories | likes, comments, views, reach, saves, shares | read + reply |
| `threads` | text, image, video, carousel, reply chains, quotes | views, likes, replies, reposts, quotes, shares, followers | read + reply |
| `youtube` | videos and Shorts, custom thumbnail | views, likes, comments, YouTube Analytics | read + reply |
| `tiktok` | videos, photo posts | views, likes, comments, shares | not in the public API |
| `website` | Markdown or HTML articles, full blog management | if the site supports it | if the site supports it |

Credentials, limits, API versions and how threads are carried on each network are in
[docs/CONNECTORS.md](docs/CONNECTORS.md). Contributions for other networks are welcome, see
[CONTRIBUTING.md](CONTRIBUTING.md).

## Quick start

```bash
cp .env.example .env        # set RELAY_API_TOKEN and RELAY_ENCRYPTION_KEY at least
go run ./cmd/relay
```

or with Docker:

```bash
docker compose up -d
```

If the `X_*` variables are set, the X account is connected automatically on first start. Other accounts are
connected from the dashboard, through the `connect_account` tool or `POST /v1/accounts`.

Any Docker host works (Dokploy, Coolify, Portainer, plain Compose): mount a volume on `/data`, expose port `8080`
behind HTTPS and set `RELAY_BASE_URL`. Every variable is described in [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

## Use it from an agent

The MCP endpoint is `https://<your-host>/mcp` (Streamable HTTP).

- **claude.ai / Claude Desktop**: Settings → Connectors → Add custom connector → URL `https://<your-host>/mcp`.
- **Claude Code**: `claude mcp add --transport http relay https://<your-host>/mcp`, then `/mcp` → relay → Authenticate.

A dashboard member approves the agent with **Full access** or **Drafts only**, and can revoke it at any time. A
static token works too:

```bash
claude mcp add --transport http relay https://<your-host>/mcp --header "Authorization: Bearer $RELAY_API_TOKEN"
```

Then ask in plain words: *"Schedule this thread on X and LinkedIn for tomorrow 9 AM, and show me the draft first."*
The full list of tools is in [docs/MCP.md](docs/MCP.md), and every tool has a REST twin in
[docs/REST_API.md](docs/REST_API.md).

## Documentation

| Guide | What is inside |
| --- | --- |
| [Configuration and deployment](docs/CONFIGURATION.md) | Environment variables, Docker, storage in an S3-compatible bucket, backups |
| [Connectors](docs/CONNECTORS.md) | Per-network capabilities, credentials, threads and per-part media, options |
| [Connect accounts](docs/CONNECT_ACCOUNTS.md) | "Connect with ..." sign-ins, redirect URIs and scopes per network |
| [Dashboard, team and organizations](docs/DASHBOARD.md) | Calendar, previews and approval, passkeys, roles, invitations, organizations |
| [MCP](docs/MCP.md) | Tools, OAuth for agents, drafts-only keys, planned drafts, history import |
| [REST API](docs/REST_API.md) | Every route and its equivalent tool, webhooks |
| [Analytics](docs/ANALYTICS.md) | What `analyze` can answer, with examples |
| [Websites](docs/WEBSITES.md) and the [Site Protocol v2](docs/SITE_PROTOCOL.md) | Plug any website in as a channel and drive its blog |
| [Feedback from agents](docs/FEEDBACK.md) | How agents report what Relay cannot do yet |

## Development

```bash
go vet ./...
go test ./...
```

Tests replay X, Facebook, Instagram, Threads, LinkedIn, YouTube, TikTok and the site protocol against fake HTTP
servers, so they need no network or credentials. See [CONTRIBUTING.md](CONTRIBUTING.md) to add a connector, and
[SECURITY.md](SECURITY.md) to report a vulnerability.

## License

[MIT](LICENSE). The visuals in [`assets/`](assets/README.md) are rendered from the scripts in `assets/src/` and
covered by the same license. Platform logos are trademarks of their respective owners, shown only to say which
networks Relay connects to.

<div align="center">
  <br>
  <img src="assets/logo-pulse.webp" alt="the relay mark" width="120">
</div>
