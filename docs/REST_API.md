# REST API

Every route except `/healthz`, `/media/*` and the dashboard (`/ui/`, its own passkey login) requires `Authorization: Bearer <RELAY_API_TOKEN>`.

| Method | Route | Equivalent tool |
| --- | --- | --- |
| GET | `/v1/providers` | `list_providers` |
| GET / POST | `/v1/accounts` | `list_accounts` / `connect_account` |
| DELETE | `/v1/accounts/{id}` | |
| POST | `/v1/accounts/{id}/import` | `import_history` |
| PUT | `/v1/accounts/{id}/avatar`, `/v1/accounts/avatar` (all accounts) | `set_account_avatar` |
| GET / POST | `/v1/posts` | `list_posts` / `schedule_post` |
| GET / PATCH / DELETE | `/v1/posts/{id}` | `get_post` / `update_post` / `delete_post` |
| POST | `/v1/posts/{id}/publish` | `publish_now` |
| GET | `/v1/posts/{id}/comments`, `/v1/comments` | `list_comments` |
| POST | `/v1/comments/reply` | `reply_comment` |
| POST | `/v1/metrics/refresh` | `refresh_metrics` |
| GET | `/v1/analytics` | `analyze` |
| GET | `/v1/posts/{id}/timeline` | `post_timeline` |
| GET | `/v1/accounts/growth` | `account_growth` |
| GET / DELETE | `/v1/oauth/grants`, `/v1/oauth/grants/{id}` | `list_oauth_grants` / `revoke_oauth_grant` |
| POST | `/v1/query` | `sql_query` |
| GET / POST | `/v1/members` | `list_members` / `invite_member` |
| POST | `/v1/accounts/connect`, `/v1/accounts/{id}/reconnect` | `start_account_connection` |
| PATCH / DELETE | `/v1/members/{id}` | `update_member` / `remove_member` (an `inv_` id revokes the invitation) |
| POST | `/v1/posts/validate` | `validate_post` |
| POST | `/v1/posts/{id}/approve` | `approve_post` |
| GET / POST | `/v1/media` | list (each with its public `url`) / upload (multipart `file` or JSON `{"url"}`) |
| POST | `/v1/media/uploads` | `create_media_upload` (`{"filename", "size", "mime"}`) |
| PUT | `/v1/uploads/{token}` | the `upload_url`: raw file bytes, **no token** (the URL is the authorization) |
| POST | `/v1/media/{id}/finalize` | `finalize_media_upload` |
| GET | `/v1/media/{id}` | `get_media` (metadata and public `url`; comma-separated ids work) |
| GET | `/v1/posts/{id}/media` | `get_media` with `post`: the post's media in publishing order |
| GET / POST | `/v1/agent/tasks` | `list_browser_tasks` / `create_browser_task` |
| POST | `/v1/agent/tasks/claim`, `/v1/agent/tasks/{id}/result` | used by the browser agent |
| POST | `/v1/feedback` | `submit_feedback` |
| GET | `/v1/feedback`, `/v1/feedback/{id}` | `list_feedback` (admin) / `get_feedback` |
| PATCH | `/v1/feedback/{id}` | `update_feedback` (admin) |
| GET | `/v1/sites/{account}` | `site_info` |
| GET / POST | `/v1/sites/{account}/articles` | `site_list_articles` / `site_create_article` |
| GET / PATCH / DELETE | `/v1/sites/{account}/articles/{article}` | `site_get_article` / `site_update_article` / `site_delete_article` |
| POST | `/v1/sites/{account}/articles/{article}/publish`, `.../unpublish` | `site_publish_article` / `site_unpublish_article` |
| GET | `/v1/sites/{account}/articles/{article}/translations` | `site_list_translations` |
| PUT / DELETE | `/v1/sites/{account}/articles/{article}/translations/{lang}` | `site_set_translation` / `site_delete_translation` |
| GET | `/v1/sites/{account}/taxonomy`, `/v1/sites/{account}/authors` | `site_taxonomy` / `site_authors` |
| POST | `/v1/sites/{account}/media` | `site_upload_media` (`{"media": "med_..."}` or `{"url": "..."}`) |
| GET | `/v1/sites/{account}/actions` | `site_actions` |
| POST | `/v1/sites/{account}/actions/{action}` | `site_action` (the body is the action's arguments) |
| POST | `/v1/tools/{name}` | any tool, JSON arguments |

```bash
curl -X POST https://<your-host>/v1/posts \
  -H "Authorization: Bearer $RELAY_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"account_ids":["acc_..."],"text":"Hello","scheduled_at":"2026-12-01T09:00:00+01:00"}'
```

`scheduled_at` is RFC 3339 with an offset, `now` (or omitted) to publish within one tick, or `draft` (optionally with
`planned_at`, see [Planned drafts](MCP.md#planned-drafts)).
`per_account` gives an account its own text; `options` carries network settings (`reply_to`, `title`, `tags`,
`media_type`, `link`...).

## Webhooks

`POST` with JSON `{"event", "at", "data"}` to `RELAY_WEBHOOK_URL`, signed with
`X-Relay-Signature: sha256=<hex hmac of the body>` using `RELAY_WEBHOOK_SECRET`.

---

[Back to the README](../README.md)
