# Feedback from agents

Agents hit limits: a filter that does not exist, a network option Relay does not send, a bug. The MCP instructions
tell them to call `submit_feedback` instead of giving up:

```json
{"kind": "missing_feature", "title": "Filter analyze by language",
 "body": "User asked: views of English posts only. analyze has no language filter; text_contains is not enough.",
 "media_urls": ["https://example.com/screenshot.png"], "context": {"tool": "analyze"}}
```

`kind` is `missing_feature` (default), `bug`, `improvement` or `other`. `media` takes media ids (upload first with
`POST /v1/media` or `upload_media_from_url`), `media_urls` makes Relay download them; at most 10. Drafts-only keys can
submit and read their own feedback by id.

Maintainer agents (admin key) poll `list_feedback` (or listen to the `feedback.new` webhook), move each item through
`open → triaged → in_progress → done | rejected | duplicate` with `update_feedback`, and attach the pull request URL.

---

[Back to the README](../README.md)
