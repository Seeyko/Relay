# Dashboard, team and organizations

A minimal dashboard at `https://<your-host>/ui/` to see what is planned, judge it and approve it, for you and your
[team](#team):

- **Calendar**: week and day views of every post across networks. Drafts with a planned time (`planned_at`) show at
  that time with a dashed outline and a "Draft" label.
- **Drafts**: every draft, dated or not, newest first. One card per `schedule_post` call, with each target network
  and the number of pre-flight problems.
- **Preview** (tap any post): a full page with everything needed to say yes or no.
  - *The slides*: a slideshow is laid out whole, every slide at once and as large as the screen allows. A click opens
    a slide full size, with a download button.
  - *The phone*: the post inside the network's own app, at the size of a real phone. Slides swipe with a finger, a
    trackpad, a mouse drag, the arrows, the dots or the keyboard; videos play with their sound; captions fold and
    unfold where the network cuts them; threads, comments and LinkedIn documents are drawn too. On a phone, the post
    fills the screen.
  - *The data*: title, caption, description, tags and hashtags, each with a copy button, the size, length and number
    of the files, the options that have an effect, and the provider's pre-flight problems, run server-side.
  - *The decision* (owners and admins): approve a draft at its planned time, give a date to one that has none, approve
    the whole group at once, publish now after a confirmation, or put a scheduled post back to draft. A post with
    problems cannot be approved, nor one that was edited since it was opened: the new version shows first.

  `J` / `K` go to the next / previous post, `←` / `→` move the slides, `Esc` closes. The page has its own address
  (`/ui/#post=<post id>`), so a post can be shared with the team. Times are in `RELAY_TIMEZONE`.

It cannot edit, delete or reply: that stays with the tools (`update_post`, `delete_post`, `reply_comment`).
What else it changes: the **Accounts** sheet connects and reconnects social accounts (see
[Connect accounts](CONNECT_ACCOUNTS.md)), the **Apps** sheet (header button) lists the agents connected with OAuth (name, access, who
approved, date, last use) and revokes them; the **Team** sheet manages members.
Media are served through Relay at `/media/`, so previews work with a private bucket.

Login is a passkey (WebAuthn, with user verification: Touch ID, Windows Hello, a security key...) or, when email is
configured, a sign-in link sent by email. To add the first passkey, open the page, expand "Add a key" and enter
`RELAY_API_TOKEN` once (it registers the passkey for the first owner). Once signed in, any member adds passkeys for
themselves from the account sheet, without the token. `RELAY_PASSKEY_REGISTRATION=off` closes registration for
everyone. Sessions last 12 hours and use a `__Host-` cookie (Secure, HttpOnly, SameSite=Strict). The dashboard needs
`RELAY_BASE_URL` on https; set `RELAY_UI=off` to disable it.

## Team

Invite people by email and give each a role:

| Role | Dashboard | OAuth apps they approve | Team |
| --- | --- | --- | --- |
| `owner` | everything | full access or drafts only | manage everyone, make owners |
| `admin` | everything | full access or drafts only | manage admins, editors, viewers |
| `editor` | everything (read, no approval) | drafts only, like `RELAY_DRAFT_TOKEN`: create and edit drafts, never publish, approve or connect accounts | |
| `viewer` | everything (read, no approval) | cannot approve apps | |

1. Set `RELAY_RESEND_API_KEY` and `RELAY_EMAIL_FROM` (a domain verified in Resend), and `RELAY_OWNER_EMAIL`.
2. Owners and admins invite from the **Team** sheet (email + role), or with `invite_member`. The invitee gets a
   link (7 days, single use) to `/ui/accept`, sets a name and is signed in.
3. Members then sign in with **Email me a link** on the login page (15 minutes, single use), and can add a passkey
   from the account sheet. The Team sheet changes roles, removes members, resends or cancels invitations.

Rules and protections:

- The last active owner can be neither removed, disabled nor demoted. Only an owner can change an owner or make one.
- The role is checked on every request. A demoted member's OAuth apps are capped at once (an editor's apps are drafts
  only, a viewer's stop working); removing or disabling a member signs them out and disconnects their apps.
- Asking for a sign-in link always gets the same answer, member or not, and is rate limited per address (3 per
  15 minutes) and per client (10 per 15 minutes). The link page only signs in when you press the button, so mail
  scanners that open links cannot use them.
- Links and codes are random, single use, stored as SHA-256 only, and never logged. Emails are short HTML + text,
  in English or French, with no images or tracking pixels, and never contain the API token. Resend's own click
  tracking, if enabled on the sending domain, rewrites links: keep it off for the Relay sender.
- Member changes, invitations, logins (with the method) and the decisions on posts are logged and kept in the
  `audit_log` table.

Upgrading from a single-owner instance: on start, existing passkeys, open sessions and OAuth apps are attached to a
new `owner` member (with `RELAY_OWNER_EMAIL` as its email, if set; else set it later with `update_member`).
Existing passkeys keep working. Without email configured, the Team sheet still lists members and changes roles.

## Organizations

An organization groups the accounts of one brand or app. It can hold any number of accounts per network, and
everything hanging off an account follows it: posts, drafts, comments, metrics, browser tasks. Media belong to the
organization they were uploaded for (their links stay public).

- **Who sees what**: owners, `RELAY_API_TOKEN`, `RELAY_DRAFT_TOKEN` and the scheduler see every organization. Other
  members see the organizations listed for them (`orgs` of `invite_member` / `update_member`, or the chips of the
  Team sheet). Everything else answers "not found", exactly like an id that does not exist.
- **Agents**: when a member approves an app with OAuth, they can limit it to one organization. Every tool takes an
  optional `org` (id, slug or name) that limits the call; `X-Relay-Org: <org>` (or `/mcp?org=<org>` with a static
  token) does it for a whole connection. `list_organizations` lists them. `sql_query` reads every organization, so
  it only works for callers who see all of them, without `org`.
- **New accounts** go to the organization of the call: `org`, or the only one the caller sees. With several and none
  given, Relay asks for one. The same remote account cannot be connected in two organizations.
- **Dashboard**: a switcher in the header filters the calendar, the drafts and the accounts (it shows when you see
  at least two organizations). Owners create and rename organizations in the Team sheet; owners and admins move an
  account from the Accounts sheet or with `move_account`.
- **Team**: an admin limited to some organizations only manages members who see nothing else, and only gives access
  to their own organizations. Organizations are created, renamed and removed by owners (`create_organization`,
  `update_organization`, `delete_organization`, which needs it to be empty).
- **Upgrading**: on start, an instance from before organizations gets one (`RELAY_DEFAULT_ORG`) holding every
  account and media; members who are not owners get access to it, so nobody's view changes.

---

[Back to the README](../README.md)
