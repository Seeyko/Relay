package ui

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/Seeyko/relay/internal/core"
	"github.com/Seeyko/relay/internal/store"
	"github.com/Seeyko/relay/internal/team"

	_ "github.com/Seeyko/relay/internal/providers/tiktok"
)

type reviewEnv struct {
	*harness
	acc   *store.Account
	owner map[string]string
}

func newReview(t *testing.T) *reviewEnv {
	t.Helper()
	h := newHarnessWith(t, func(u *UI) {
		u.Svc = &core.Service{Store: u.Store}
		u.Team = team.New(u.Store, nil, "http://localhost", u.Log)
	})
	acc := &store.Account{Provider: "x", Name: "Acme", Handle: "acme"}
	if err := h.st.CreateAccount(t.Context(), acc); err != nil {
		t.Fatal(err)
	}
	return &reviewEnv{harness: h, acc: acc, owner: signedIn(t, h.st, store.RoleOwner, "o@example.com")}
}

// post stores a post of the X account; at is its planned time (draft) or its schedule.
func (e *reviewEnv) post(status, text string, at *time.Time) *store.Post {
	e.t.Helper()
	p := &store.Post{AccountID: e.acc.ID, Status: status, Parts: []string{text}}
	if status == store.StatusDraft {
		p.PlannedAt = at
	} else {
		p.ScheduledAt = at
	}
	if err := e.st.CreatePost(context.Background(), p); err != nil {
		e.t.Fatal(err)
	}
	return p
}

func (e *reviewEnv) decide(p *store.Post, what string, body map[string]any) (int, map[string]any) {
	e.t.Helper()
	if body == nil {
		body = map[string]any{}
	}
	return e.do("POST", "/ui/api/posts/"+p.ID+"/"+what, body, e.owner)
}

func (e *reviewEnv) stored(p *store.Post) *store.Post {
	e.t.Helper()
	got, err := e.st.GetPost(context.Background(), p.ID)
	if err != nil {
		e.t.Fatal(err)
	}
	return got
}

func in(d time.Duration) *time.Time {
	t := time.Now().UTC().Add(d).Truncate(time.Second)
	return &t
}

func TestApproveAndHold(t *testing.T) {
	e := newReview(t)
	at := in(48 * time.Hour)
	p := e.post(store.StatusDraft, "hello", at)

	code, out := e.decide(p, "approve", nil)
	if code != 200 {
		t.Fatalf("approve: %d %v", code, out)
	}
	// The answer is the new preview, so the page shows the outcome at once.
	shown := out["posts"].([]any)[0].(map[string]any)["post"].(map[string]any)
	if shown["id"] != p.ID || shown["status"] != store.StatusScheduled {
		t.Fatalf("approve should answer with the scheduled post: %v", out)
	}
	if got := e.stored(p); got.Status != store.StatusScheduled || got.ScheduledAt == nil || !got.ScheduledAt.Equal(*at) || got.PlannedAt != nil {
		t.Fatalf("approved at its planned time: %+v", got)
	}
	if code, _ := e.decide(p, "approve", nil); code != 409 {
		t.Fatalf("approve twice: want 409, got %d", code)
	}

	if code, out := e.decide(p, "draft", nil); code != 200 {
		t.Fatalf("back to draft: %d %v", code, out)
	}
	if got := e.stored(p); got.Status != store.StatusDraft || got.ScheduledAt != nil || got.PlannedAt == nil || !got.PlannedAt.Equal(*at) {
		t.Fatalf("a held post keeps its time as planned_at: %+v", got)
	}
	if code, _ := e.decide(p, "draft", nil); code != 409 {
		t.Fatalf("hold a draft: want 409, got %d", code)
	}

	log, err := e.st.ListAudit(t.Context(), 10)
	if err != nil {
		t.Fatal(err)
	}
	seen := map[string]bool{}
	for _, l := range log {
		if l.Target == p.ID {
			seen[l.Action] = true
		}
	}
	if !seen["post.approve"] || !seen["post.draft"] {
		t.Fatalf("both decisions should be in the audit log: %v", seen)
	}
}

// An agent may edit a draft while someone reads it: only what was read can be approved.
func TestApproveWhatWasSeen(t *testing.T) {
	e := newReview(t)
	p := e.post(store.StatusDraft, "before", in(time.Hour))
	seen := e.stored(p).UpdatedAt

	edited := e.stored(p)
	edited.Parts = []string{"after"}
	if err := e.st.UpdatePost(t.Context(), edited); err != nil {
		t.Fatal(err)
	}
	if code, out := e.decide(p, "approve", map[string]any{"seen": seen}); code != 412 {
		t.Fatalf("approve an older version: want 412, got %d %v", code, out)
	}
	if got := e.stored(p); got.Status != store.StatusDraft {
		t.Fatalf("an unread edit must not be scheduled: %+v", got)
	}
	if code, out := e.decide(p, "approve", map[string]any{"seen": e.stored(p).UpdatedAt}); code != 200 {
		t.Fatalf("approve the version on screen: %d %v", code, out)
	}
}

func TestApproveNeedsADateToCome(t *testing.T) {
	e := newReview(t)
	for name, c := range map[string]struct {
		planned *time.Time
		at      string
		want    int
	}{
		"no date":           {nil, "", 400},
		"planned in past":   {in(-time.Hour), "", 400},
		"past date asked":   {in(time.Hour), in(-time.Minute).Format(time.RFC3339), 400},
		"not a date":        {in(time.Hour), "tomorrow", 400},
		"another date":      {in(time.Hour), in(72 * time.Hour).Format(time.RFC3339), 200},
		"undated, dated":    {nil, in(24 * time.Hour).Format(time.RFC3339), 200},
		"now, when asked":   {nil, "now", 200},
		"now, planned past": {in(-time.Hour), "now", 200},
	} {
		p := e.post(store.StatusDraft, name, c.planned)
		code, out := e.decide(p, "approve", map[string]any{"at": c.at})
		if code != c.want {
			t.Errorf("%s: want %d, got %d %v", name, c.want, code, out)
			continue
		}
		got := e.stored(p)
		if c.want != 200 {
			if got.Status != store.StatusDraft {
				t.Errorf("%s: a refused approval must leave the draft alone, got %s", name, got.Status)
			}
			continue
		}
		if got.Status != store.StatusScheduled || got.ScheduledAt == nil {
			t.Errorf("%s: %+v", name, got)
		} else if c.at == "now" && got.ScheduledAt.After(time.Now().Add(time.Second)) {
			t.Errorf("%s: scheduled at %s", name, got.ScheduledAt)
		} else if c.at != "now" && got.ScheduledAt.Format(time.RFC3339) != c.at {
			t.Errorf("%s: want %s, got %s", name, c.at, got.ScheduledAt)
		}
	}
}

func TestApproveRefusesProblems(t *testing.T) {
	e := newReview(t)
	p := e.post(store.StatusDraft, strings.Repeat("a", 300), in(time.Hour))
	code, out := e.decide(p, "approve", nil)
	if code != 409 || !strings.Contains(out["error"].(string), "280") {
		t.Fatalf("a post the network would refuse: %d %v", code, out)
	}
	if got := e.stored(p); got.Status != store.StatusDraft {
		t.Fatalf("still a draft: %s", got.Status)
	}
	if code, _ := e.decide(e.post(store.StatusPublished, "out", nil), "draft", nil); code != 409 {
		t.Fatalf("a published post cannot go back to draft: %d", code)
	}
}

func TestReviewRoles(t *testing.T) {
	e := newReview(t)
	p := e.post(store.StatusDraft, "hello", in(time.Hour))
	paths := []string{"/ui/api/posts/" + p.ID + "/approve", "/ui/api/posts/" + p.ID + "/draft"}
	for _, path := range paths {
		if code, _ := e.do("POST", path, map[string]any{}, nil); code != 401 {
			t.Errorf("%s without session: want 401, got %d", path, code)
		}
		if code, _ := e.do("POST", path, map[string]any{}, map[string]string{"Cookie": e.owner["Cookie"], "Origin": "https://evil.example"}); code != 403 {
			t.Errorf("%s from another origin: want 403, got %d", path, code)
		}
	}
	for role, may := range map[string]bool{store.RoleOwner: true, store.RoleAdmin: true, store.RoleEditor: false, store.RoleViewer: false} {
		who := signedIn(t, e.st, role, role+"@example.com")
		if _, me := e.do("GET", "/ui/api/me", nil, who); me["approve"] != may {
			t.Errorf("me.approve of %s: %v", role, me["approve"])
		}
		if may {
			continue
		}
		for _, path := range paths {
			if code, _ := e.do("POST", path, map[string]any{}, who); code != 403 {
				t.Errorf("%s by %s: want 403, got %d", path, role, code)
			}
		}
	}

	// An admin decides for the organizations they see, and only for those.
	other, err := e.st.CreateOrg(t.Context(), "Garden", "")
	if err != nil {
		t.Fatal(err)
	}
	u, err := e.st.CreateUser(t.Context(), &store.User{Email: "g@example.com", Role: store.RoleAdmin, WebAuthnID: "wa-g", Orgs: []string{other.ID}})
	if err != nil {
		t.Fatal(err)
	}
	tok := randomToken()
	if err := e.st.CreateSession(t.Context(), hashToken(tok), u.ID, "", "email", time.Now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}
	for _, path := range paths {
		if code, _ := e.do("POST", path, map[string]any{}, map[string]string{"Cookie": "relay_session=" + tok}); code != 404 {
			t.Errorf("%s in another organization: want 404, got %d", path, code)
		}
	}
	if got := e.stored(p); got.Status != store.StatusDraft {
		t.Fatalf("nobody approved it: %s", got.Status)
	}
}

// Going through a queue of posts must not hit the limit meant for sign-in attempts, nor use it up.
func TestReviewIsNotRateLimitedLikeSignIn(t *testing.T) {
	e := newReview(t)
	p := e.post(store.StatusDraft, "hello", in(time.Hour))
	for i := range 15 {
		for _, what := range []string{"approve", "draft"} {
			if code, out := e.decide(p, what, nil); code != 200 {
				t.Fatalf("%s number %d: %d %v", what, i+1, code, out)
			}
		}
	}
	if code, _ := e.do("POST", "/ui/api/login/begin", map[string]any{}, nil); code != 200 {
		t.Fatalf("sign-in after a long review: %d", code)
	}
}

// TikTok sends images as a photo post, with a title and a long description, even when options.media_type is not set.
func TestTikTokPreview(t *testing.T) {
	e := newReview(t)
	ctx := t.Context()
	acc := &store.Account{Provider: "tiktok", Name: "Acme", Handle: "acme"}
	if err := e.st.CreateAccount(ctx, acc); err != nil {
		t.Fatal(err)
	}
	add := func(name, mime string) string {
		m := &store.Media{Filename: name, Mime: mime, Size: 1200, Path: "/data/media/med_" + name}
		if err := e.st.CreateMedia(ctx, m); err != nil {
			t.Fatal(err)
		}
		return m.ID
	}
	slides, clip := []string{add("1.jpg", "image/jpeg"), add("2.jpg", "image/jpeg")}, []string{add("clip.mp4", "video/mp4")}
	text := "Five skateparks to ride\n\nThe last one is close to you. #skatepark"
	for name, c := range map[string]struct {
		media        []string
		opts         map[string]any
		title, label string
		limit        int
	}{
		"slideshow":               {slides, map[string]any{"title": "Five parks"}, "Five parks", "description", 4000},
		"slideshow without title": {slides, nil, "Five skateparks to ride", "description", 4000},
		"photo asked":             {slides, map[string]any{"media_type": "photo", "title": "Five parks"}, "Five parks", "description", 4000},
		"video":                   {clip, map[string]any{"title": "Five parks"}, "", "caption", 2200},
	} {
		pv := e.ui.Svc.PreviewPost(ctx, &store.Post{ID: "post_x", AccountID: acc.ID, Status: store.StatusDraft, Parts: []string{text}, Media: c.media, Options: c.opts}, acc)
		title := ""
		if pv.Title != nil {
			title = pv.Title.Text
		}
		if title != c.title || len(pv.Texts) != 1 || pv.Texts[0].Label != c.label || pv.Texts[0].Limit != c.limit || pv.Texts[0].Text != text {
			t.Errorf("%s: title %q, texts %+v", name, title, pv.Texts)
		}
	}
	long := strings.Repeat("é", 200)
	pv := e.ui.Svc.PreviewPost(ctx, &store.Post{ID: "post_x", AccountID: acc.ID, Status: store.StatusDraft, Parts: []string{long}, Media: slides}, acc)
	if pv.Title == nil || pv.Title.Text != strings.Repeat("é", 90) {
		t.Errorf("a title taken from the text is cut to 90 characters: %+v", pv.Title)
	}
}
