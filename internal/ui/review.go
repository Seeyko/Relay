package ui

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/Seeyko/relay/internal/core"
	"github.com/Seeyko/relay/internal/store"
)

// The decisions of the preview page (owners and admins): approve a draft, put a scheduled post back to draft.
// Both answer with the new preview of the group.

// approve schedules a draft at "at" (RFC 3339) or at its planned time. It goes out at once only when "at" is
// "now": a missing or past date is refused, so that a click never publishes by surprise. "seen" is the updated_at
// of the post on screen: what was edited since then has to be read again before it is approved.
func (ui *UI) approve(w http.ResponseWriter, r *http.Request) {
	var in struct {
		At   string    `json:"at"`
		Seen time.Time `json:"seen"`
	}
	if !decodeBody(w, r, &in) {
		return
	}
	ctx := r.Context()
	p, err := ui.Store.GetPost(ctx, r.PathValue("id"))
	if err != nil {
		reviewErr(w, err)
		return
	}
	if !in.Seen.IsZero() && !in.Seen.Equal(p.UpdatedAt) {
		jsonErr(w, http.StatusPreconditionFailed, "this post changed since you opened it")
		return
	}
	at := strings.TrimSpace(in.At)
	if at != "now" {
		when := p.PlannedAt
		if at != "" {
			t, err := time.Parse(time.RFC3339, at)
			if err != nil {
				jsonErr(w, http.StatusBadRequest, "at must be RFC 3339 or now")
				return
			}
			when = &t
		}
		if p.Status == store.StatusDraft && (when == nil || !when.After(ui.now())) {
			jsonErr(w, http.StatusBadRequest, "this draft has no date to come: pick one")
			return
		}
		if when != nil {
			at = when.UTC().Format(time.RFC3339)
		}
	}
	acc, err := ui.Store.GetAccount(ctx, p.AccountID)
	if err != nil && !errors.Is(err, store.ErrNotFound) {
		reviewErr(w, err)
		return
	}
	if pv := ui.svc().PreviewPost(ctx, p, acc); len(pv.Problems) > 0 {
		jsonErr(w, http.StatusConflict, "fix before publishing: "+strings.Join(pv.Problems, "; "))
		return
	}
	if _, err := ui.svc().Approve(ctx, p.ID, at); err != nil {
		reviewErr(w, err)
		return
	}
	ui.audit(r, "post.approve", p.ID, at)
	ui.preview(w, r)
}

// backToDraft holds a scheduled post: it keeps its time as planned_at and waits for a new approval.
func (ui *UI) backToDraft(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	p, err := ui.Store.GetPost(ctx, r.PathValue("id"))
	if err != nil {
		reviewErr(w, err)
		return
	}
	if p.Status != store.StatusScheduled {
		jsonErr(w, http.StatusConflict, "post is "+p.Status+", not scheduled")
		return
	}
	draft := "draft"
	if _, err := ui.svc().UpdatePost(ctx, p.ID, core.UpdateInput{ScheduledAt: &draft}); err != nil {
		reviewErr(w, err)
		return
	}
	ui.audit(r, "post.draft", p.ID, "")
	ui.preview(w, r)
}

func reviewErr(w http.ResponseWriter, err error) {
	var bad *core.ErrInvalid
	switch {
	case errors.Is(err, store.ErrNotFound):
		jsonErr(w, http.StatusNotFound, "not found")
	case errors.As(err, &bad):
		jsonErr(w, http.StatusConflict, bad.Msg)
	default:
		jsonErr(w, http.StatusInternalServerError, "storage error")
	}
}
