# Websites

Any site that implements the [Relay Site Protocol](SITE_PROTOCOL.md) is an account like the others
(`provider: website`, credentials `base_url` and `token`). With **v2**, agents drive the site's blog:

- `schedule_post` on a website account creates an article when the post goes out (options `title`, `slug`, `excerpt`,
  `tags`, `category`, `lang`, `cover`, `author_id`, `status` published/draft/scheduled, `published_at`,
  `body_format` markdown/html, `extra`), with Relay's retries and calendar.
- The `site_*` tools read and change the site's content directly: list and read articles (drafts included), create,
  edit (`expected_updated_at` prevents overwriting someone else's change), publish, schedule, unpublish, delete,
  translations (manual or machine), categories, tags, authors and media (from Relay's library or a URL the site
  downloads).
- **Extensions**: a site lists its own features in `/info` (search, image import to its CDN, blog analytics,
  re-translation...). `site_actions` shows them with their JSON Schema and `site_action` calls one; Relay has no code
  for any of them.
- Every tool checks the site's capabilities first and refuses cleanly when one is missing. `/info` is cached
  5 minutes per account (`site_info` with `refresh: true` reads it again).
- Drafts-only keys may read, create drafts, edit drafts and their translations, upload media and call extensions that
  are read-only and not `admin`. Publishing, unpublishing and deleting need an admin key.
- `delete_post` with `delete_on_site: true` also deletes the article of a website post on the site.
- v1 sites keep working for publishing, metrics, comments and history; the `site_*` tools need v2.

Check a site's implementation with the conformance checker built into the binary:

```bash
relay site-check https://example.com "$SITE_TOKEN"          # read-only checks of every declared capability
relay site-check https://example.com "$SITE_TOKEN" --write  # also creates, edits and deletes one draft (never publishes)
```

It prints `PASS` / `FAIL` / `WARN` / `SKIP` per check and exits `1` when a check fails.

---

[Back to the README](../README.md)
