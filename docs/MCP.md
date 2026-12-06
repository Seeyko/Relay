# Use it from an agent (MCP)

The MCP endpoint is `https://<your-host>/mcp` (Streamable HTTP), authenticated with `Authorization: Bearer <RELAY_API_TOKEN>`.
With Claude Code:

```bash
claude mcp add --transport http relay https://<your-host>/mcp --header "Authorization: Bearer $RELAY_API_TOKEN"
```

Tools:

- Organizations: `list_organizations`, `create_organization`, `update_organization`, `delete_organization`, `move_account`; every tool also takes `org`
- Accounts: `list_providers`, `list_accounts`, `connect_account`, `import_history`, `set_account_avatar`
- Posts: `validate_post`, `schedule_post`, `list_posts`, `get_post`, `update_post`, `approve_post`, `delete_post`, `publish_now`, `upload_media_from_url`, `get_media` (public links of media, or of every media of a post, to show them to a person)
- Local files (an agent with only the MCP connection and a file on its disk): `create_media_upload` (`filename`, `size`,
  optional `mime`) returns a media `id` and a one-time `upload_url`, valid 1 hour. `PUT` the raw bytes to it with no
  `Authorization` header (`curl -X PUT -H 'Content-Type: video/mp4' --data-binary @clip.mp4 '<upload_url>'`), then
  `finalize_media_upload` with the id, and use the id in `schedule_post`. The URL carries a token sealed with
  `RELAY_ENCRYPTION_KEY` (no server state), accepts exactly `size` bytes once, and needs `RELAY_BASE_URL`.
- Deleting: `delete_post` removes the post from Relay only. `delete_post` with `remote: true` (REST:
  `DELETE /v1/posts/{id}?remote=true`) first deletes the published post from the network, with every part of its
  thread: X and Threads delete each reply, last first; Facebook and LinkedIn delete the post, which removes the
  page's comments with it. If the network refuses, the post stays in Relay and the call can be repeated (ids that are
  already gone count as deleted). Threads needs the `threads_delete` permission. Instagram, TikTok, YouTube and
  websites answer 400: delete the post on the network, then call `delete_post` without `remote`.
- Analytics: `analyze`, `post_timeline`, `account_growth`, `refresh_metrics`, `sql_query`
- Conversations: `list_comments`, `reply_comment`
- Browser agent: `create_browser_task`, `list_browser_tasks`
- Connected apps (admin): `list_oauth_grants`, `revoke_oauth_grant`
- Website content (Site Protocol v2, `account_id` of a website account): `site_info`, `site_list_articles`, `site_get_article`,
  `site_create_article`, `site_update_article`, `site_publish_article`, `site_unpublish_article`, `site_delete_article`,
  `site_taxonomy`, `site_authors`, `site_list_translations`, `site_set_translation`, `site_delete_translation`,
  `site_upload_media`, `site_actions`, `site_action`. `site_publish_article` with `scheduled_at` lets Relay publish an
  existing draft (and its translations) at a set time. See [Websites](WEBSITES.md)
- Team (admin): `list_members`, `invite_member`, `update_member` (role, disabled, email, name; `action: resend|revoke`
  for a pending invitation), `remove_member`. Called through an OAuth app, they act as the member who approved it

## Connect an agent with OAuth

Agents that support MCP authorization (claude.ai, Claude Desktop, Claude Code, ChatGPT...) connect with the URL
alone: a dashboard member approves them, no token to copy.

- **claude.ai / Claude Desktop**: Settings → Connectors → Add custom connector → URL `https://<your-host>/mcp`.
- **Claude Code**: `claude mcp add --transport http relay https://<your-host>/mcp`, then `/mcp` → relay → Authenticate.

The app opens `https://<your-host>/oauth/authorize`. Sign in (passkey or email link) if needed, pick **Full access**
(`relay:admin`) or **Drafts only** (`relay:drafts`, the same rights as `RELAY_DRAFT_TOKEN`), then **Approve**:
every approval asks for a fresh check, even inside a dashboard session: your passkey again (with PIN or
biometrics), or, if you have no passkey, a 6-digit code sent to your email (10 minutes, 5 attempts, single use).
Your role caps the choice (editors: drafts only; viewers cannot approve), and the Apps sheet shows who approved
each app. Revoke an app from the Apps sheet (owners and admins: any app; others: their own), with
`revoke_oauth_grant` or `DELETE /v1/oauth/grants/{id}`.

How it works (MCP authorization spec 2025-06-18 and later):

| Endpoint | |
| --- | --- |
| `GET /.well-known/oauth-protected-resource` (and `.../mcp`) | protected resource metadata (RFC 9728) |
| `GET /.well-known/oauth-authorization-server` (and `/.well-known/openid-configuration`) | server metadata (RFC 8414) |
| `POST /oauth/register` | dynamic client registration (RFC 7591), rate limited, at most 200 apps |
| `GET /oauth/authorize` | consent page (code flow, PKCE S256 required, `resource` = `https://<your-host>/mcp`) |
| `POST /oauth/token` | `authorization_code` and `refresh_token` |
| `POST /oauth/revoke` | revocation (RFC 7009): disconnects the app |

- Clients are public: no secret is issued (`token_endpoint_auth_method: none`). A client that sends a secret
  anyway (`client_secret_post` or `client_secret_basic`) is identified by its `client_id` and the secret is
  ignored: PKCE proves the request.
- Redirect URIs must be https, or http on `127.0.0.1`, `[::1]` or `localhost` (any port at authorization time,
  RFC 8252). They are matched exactly otherwise.
- Codes live 60 seconds and work once: a code used twice revokes everything issued from it.
- Access tokens live 1 hour. Refresh tokens live 30 days, are replaced on every use, and a replaced refresh
  token used again revokes the whole connection. A connection lasts at most 90 days, then the app asks again.
- Tokens are opaque and bound to `https://<your-host>/mcp`; Relay stores only their SHA-256. They work on `/mcp`
  and `/v1`, next to `RELAY_API_TOKEN` and `RELAY_DRAFT_TOKEN`, which keep working.
- OAuth needs the dashboard (`RELAY_BASE_URL` on https). With `RELAY_UI=off` or `RELAY_OAUTH=off`, the metadata
  answers 404 and agents use the static tokens.

## Profile pictures

Relay copies each account's profile picture (Page logo for LinkedIn and Facebook) from the network into
its media library on connect, on `import_history` and at most once a day with the account counters.
`set_account_avatar` (or `PUT /v1/accounts/{id}/avatar`, `PUT /v1/accounts/avatar` for every account) sets
one picture by hand: `{"media": "<media id>"}` or `{"media_url": "https://..."}`. It wins over the
network's picture until `{"clear": true}`. The dashboard draws it in every post preview.

## Drafts-only keys

Set `RELAY_DRAFT_TOKEN` and give that key to sub-agents. With it, `schedule_post` always creates drafts,
`update_post` only edits drafts, and publishing, replying, approving and account changes are hidden and refused.
An admin key (or a human) releases drafts with `approve_post`.

A date a drafter passes in `scheduled_at` becomes the draft's `planned_at`, so the owner sees it in the calendar.

## Planned drafts

A draft can carry `planned_at`, the time it is meant to go out. It never publishes anything by itself:

- `schedule_post` with `"scheduled_at": "draft", "planned_at": "2026-12-01T09:00:00+01:00"` creates a dated draft.
  `planned_at` with a real `scheduled_at` is refused.
- `update_post` sets it (`"planned_at": "<RFC 3339>"`) or clears it (`""` or `"none"`), on drafts only. Moving a
  scheduled post back to `"draft"` keeps its time as `planned_at`.
- `approve_post` without `scheduled_at` schedules the draft at its `planned_at` when that is still in the future.
  Otherwise (no planned time, or a past one) it publishes within one tick, as before. An explicit `scheduled_at` wins.
- `get_post`, `list_posts` and the REST API return `planned_at`; `from`/`to` filters date drafts by it.

## History import and visuals

`import_history` (or `POST /v1/accounts/{id}/import`) archives an account's past posts with their text and metrics,
and copies each post's **visuals** into the media library, so `post.media` lists them and the dashboard shows them
like posts made in Relay. A visual is a photo of a photo post or carousel, or the cover of a video. Video files are
never downloaded. The networks serve visuals through signed CDN links that expire, so Relay downloads them during
the import and never keeps the remote link. Media go to the bucket when `RELAY_S3_*` is set, else to `/data/media`.

- At most 10 visuals per post; an image over 15 MB, or a link that does not answer with an image, is skipped.
- Best effort: a failed download is logged (`import: visual download failed`) and counted in `visuals_failed`. The post
  is still imported.
- Re-running `import_history` refreshes metrics and fills the visuals of imported posts that have none yet (backfill).
  It never downloads again for a post that has visuals and never changes posts created in Relay.
- `"visuals": false` imports text and metrics only.
- The result is `{"created", "updated", "visuals", "visuals_failed"}`.

Where each connector finds the visuals (in the same request as the posts, except LinkedIn):

| Provider | Field | Size |
| --- | --- | --- |
| `x` | `media.url` (photos, `?name=medium`, at most 1200 px), `preview_image_url` (videos, GIFs) | 100-300 KB |
| `instagram` | `media_url` (images), `thumbnail_url` (videos, Reels), `children{...}` (carousels) | 100-400 KB (1080 px) |
| `facebook` | `attachments{media{image{src}},subattachments}`, else `full_picture` (link previews) | 50-150 KB (720 px) |
| `threads` | `media_url` (images), `thumbnail_url` (videos), `children{...}` (carousels) | 100-400 KB |
| `tiktok` | `cover_image_url` | 30-100 KB |
| `youtube` | `snippet.thumbnails`: maxres, then standard, high, medium | 50-200 KB (1280x720) |
| `linkedin-page` | image URNs (also article thumbnails) via `GET /rest/images?ids=List(...)` (`downloadUrl`), video URNs via `GET /rest/videos?ids=List(...)` (`thumbnail`), 50 per call | the original upload: 0.2-5 MB |

Expect about 0.1-0.3 MB per single-image or video post, and up to 10 times that for a carousel. LinkedIn serves the
original file, so its posts are the heaviest. Not imported: LinkedIn documents (the API gives the PDF, not a preview
image), polls and text posts, reposts (the visual belongs to someone else), and images the network withholds
(Instagram omits `media_url` for media with copyrighted music).

---

[Back to the README](../README.md)
