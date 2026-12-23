"use strict";
// The post preview, a page of its own to judge a post: every slide cut side by side, the post in a phone that
// swipes like the real app, every text ready to copy, what the network will get, and the decision (approve, or
// back to draft). On a real phone, the post itself fills the screen.
// Uses the helpers of app.js and the mockups of mockups.js. textContent only, like the rest of the dashboard.

const PT = FR
  ? { draft: "Brouillon", scheduled: "Programmé", publishing: "Publication en cours", published: "Publié", failed: "Échec",
      ready: "Prêt", toDate: "Date à choisir", fix: (n) => `${n} à corriger`, date: "Date de publication",
      approve: "Approuver", approveAll: (n) => `Tout approuver (${n})`, hold: "Remettre en brouillon", schedule: "Programmer",
      now: "Publier maintenant", askNow: (who) => `Publier maintenant sur ${who} ?`, see: "Voir le post",
      changed: "Ce post a changé depuis que tu l'as ouvert. Voici la nouvelle version.",
      prevPost: "Post précédent (K)", nextPost: "Post suivant (J)", prevSlide: "Slide précédente", nextSlide: "Slide suivante",
      copy: "Copier", copied: "Copié", copyFail: "Copie impossible", copyAll: "Tout copier", download: "Télécharger",
      hashtags: (n) => `${n} hashtag${n > 1 ? "s" : ""}`, slides: (n) => `${n} slides`, files: (n) => `${n} médias`, mixed: "tailles différentes", yes: "Oui", no: "Non", none: "Aucune",
      inboxVideo: "TikTok ne reçoit pas la légende d'une vidéo envoyée dans la boîte de réception : colle-la dans l'app.",
      label: { post: "Post", caption: "Légende", title: "Titre", description: "Description", comment: "Commentaire", body: "Texte", tags: "Tags" },
      fact: { kind: "Type", format: "Format", length: "Durée", sending: "Envoi", visibility: "Visibilité", interactions: "Interactions",
        music: "Musique auto", brand: "Partenariat", ai: "Généré par IA", cover: "Couverture", kids: "Pour enfants", trial: "Reel d'essai",
        collab: "Avec", link: "Lien", topic: "Sujet", replies: "Réponses", document: "Document" },
      value: { inbox: "Boîte de réception", direct: "Direct", comment: "Commentaires", duet: "Duos", stitch: "Collages", PUBLIC_TO_EVERYONE: "Tout le monde", MUTUAL_FOLLOW_FRIENDS: "Amis",
        FOLLOWER_OF_CREATOR: "Abonnés", SELF_ONLY: "Moi uniquement", public: "Publique", unlisted: "Non répertoriée", private: "Privée",
        MANUAL: "Passage manuel", SS_PERFORMANCE: "Passage auto si ça marche", everyone: "Tout le monde", accounts_you_follow: "Comptes suivis",
        mentioned_only: "Mentionnés", followers_only: "Abonnés", parent_post_author_only: "Auteur du post", own: "Ma marque", paid: "Sponsorisé", slide: "Slide" } }
  : { draft: "Draft", scheduled: "Scheduled", publishing: "Publishing", published: "Published", failed: "Failed",
      ready: "Ready", toDate: "Pick a date", fix: (n) => `${n} to fix`, date: "Publishing date",
      approve: "Approve", approveAll: (n) => `Approve all (${n})`, hold: "Back to draft", schedule: "Schedule",
      now: "Publish now", askNow: (who) => `Publish now on ${who}?`, see: "View post",
      changed: "This post changed since you opened it. Here is the new version.",
      prevPost: "Previous post (K)", nextPost: "Next post (J)", prevSlide: "Previous slide", nextSlide: "Next slide",
      copy: "Copy", copied: "Copied", copyFail: "Could not copy", copyAll: "Copy all", download: "Download",
      hashtags: (n) => `${n} hashtag${n > 1 ? "s" : ""}`, slides: (n) => `${n} slides`, files: (n) => `${n} files`, mixed: "mixed sizes", yes: "Yes", no: "No", none: "None",
      inboxVideo: "TikTok does not receive the caption of a video sent to the inbox: paste it in the app.",
      label: { post: "Post", caption: "Caption", title: "Title", description: "Description", comment: "Comment", body: "Text", tags: "Tags" },
      fact: { kind: "Type", format: "Format", length: "Length", sending: "Sent to", visibility: "Visibility", interactions: "Interactions",
        music: "Auto music", brand: "Partnership", ai: "AI-generated", cover: "Cover", kids: "Made for kids", trial: "Trial reel",
        collab: "With", link: "Link", topic: "Topic", replies: "Replies", document: "Document" },
      value: { inbox: "Inbox", direct: "Direct", comment: "Comments", duet: "Duet", stitch: "Stitch", PUBLIC_TO_EVERYONE: "Everyone", MUTUAL_FOLLOW_FRIENDS: "Friends",
        FOLLOWER_OF_CREATOR: "Followers", SELF_ONLY: "Only me", public: "Public", unlisted: "Unlisted", private: "Private",
        MANUAL: "Graduates by hand", SS_PERFORMANCE: "Graduates if it performs", everyone: "Everyone", accounts_you_follow: "Accounts you follow",
        mentioned_only: "Mentioned only", followers_only: "Followers", parent_post_author_only: "Post author", own: "My brand", paid: "Sponsored", slide: "Slide" } };

const UP_ICON = "M6 15l6-6 6 6", DOWN_ICON = "M6 9l6 6 6-6", LEFT_ICON = "M15 5l-7 7 7 7", RIGHT_ICON = "M9 5l7 7-7 7";

// The open preview: the posts of the group (data), the one shown (i), its media, their sizes and the current slide.
const page = { data: null, i: 0, tz: "UTC", media: [], sizes: [], pager: pager(0), short: false, nav: null, seq: 0 };
const shown = () => page.data.posts[page.i];
const provider = (pp) => (pp.account && pp.account.provider) || "";
const accountName = (pp) => (pp.account ? pp.account.name || at(pp.account.handle) : "?");

function iconBtn(d, label, fn, cls = "icon") {
  const b = el("button", cls); b.type = "button";
  b.setAttribute("aria-label", label); b.title = label;
  b.append(svg(d));
  b.addEventListener("click", fn);
  return b;
}
function safeURL(u) {
  try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch { return null; }
}

// ---------- open and close ----------

// The preview has its own address: Back closes it, a reload or a shared link opens it again.
const postInHash = () => (location.hash.match(/^#post=([\w-]+)$/) || [])[1];
function openFromHash() { const id = postInHash(); if (id) openPreview({ id }); }

async function openPreview(p) {
  const dlg = $("preview"), body = $("preview-body");
  page.nav = neighbours(p);
  dlg.classList.add("page");
  if (!dlg.open) {
    body.replaceChildren();
    lockPage(); dlg.showModal();
    // showModal focuses the first button, which draws a ring on touch screens: focus the page itself.
    body.tabIndex = -1; body.focus({ preventScroll: true });
  }
  if (postInHash() !== p.id) history.pushState({ post: true }, "", "#post=" + p.id);
  await showPost(p.id);
}

function onPreviewClosed() {
  const dlg = $("preview");
  unlockPage();
  if (!dlg.classList.contains("page")) return; // another sheet
  dlg.classList.remove("page");
  page.seq++; page.data = null;
  closeViewer();
  $("preview-body").replaceChildren(); // stops the videos
  if (!postInHash()) return;
  if (history.state && history.state.post) history.back(); else history.replaceState(null, "", location.pathname);
}

addEventListener("popstate", () => {
  const dlg = $("preview");
  if (postInHash()) { if (!$("app").hidden) openFromHash(); return; }
  if (!dlg.open || !dlg.classList.contains("page")) return;
  if (!closeViewer()) return dlg.close();
  history.pushState({ post: true }, "", "#post=" + shown().post.id); // Back only closed the full-size slides
});

// ---------- from one post to the next ----------

// neighbours lists the posts of the view behind, one per group, in its order. The calendar goes on past the week
// it shows: ends says from where, in each direction.
function neighbours(p) {
  const nav = { list: [], i: 0, ends: {} };
  const drafts = state.view === "drafts";
  join(nav, drafts ? state.drafts.map((g) => ({ id: g.posts[0].id, group: g.group_id })) : state.posts.map((x) => ({ id: x.id, group: x.group_id })), 1);
  const i = nav.list.findIndex((x) => x.id === p.id || (p.group_id && x.group === p.group_id));
  if (i < 0) return { list: [{ id: p.id }], i: 0, ends: {} };
  nav.i = i;
  if (!drafts && state.loadedFrom) nav.ends = { "-1": state.loadedFrom, 1: addDays(state.loadedFrom, 7) };
  return nav;
}
function join(nav, posts, dir) {
  for (const x of dir > 0 ? posts : [...posts].reverse()) {
    if (nav.list.some((y) => y.group === x.group)) continue;
    if (dir > 0) nav.list.push(x); else { nav.list.unshift(x); nav.i++; }
  }
}
async function lookFurther(nav, dir) {
  const from = nav.ends[dir];
  if (!from) return;
  nav.ends[dir] = null;
  const to = addDays(from, 40 * dir);
  const [a, b] = (dir > 0 ? [from, to] : [to, from]).map((d) => encodeURIComponent(d.toISOString()));
  try {
    const posts = (await api(`calendar?from=${a}&to=${b}`)).posts || [];
    if (posts.length) nav.ends[dir] = to;
    join(nav, posts.sort((x, y) => new Date(x.at) - new Date(y.at)).map((x) => ({ id: x.id, group: x.group_id })), dir);
  } catch { /* the arrow stays off */ }
}

function stepPost(dir) {
  const nav = page.nav, next = nav.list[nav.i + dir];
  if (!next) return;
  nav.i += dir;
  history.replaceState(history.state, "", "#post=" + next.id);
  showPost(next.id);
}

const fetchPost = (id) => api("posts/" + encodeURIComponent(id));

// The next post and its images are loaded ahead, to show at once. It is good for a minute, and once.
let ahead = null;
function loadAhead(id) {
  const next = { id, at: Date.now(), data: fetchPost(id) };
  ahead = next;
  next.data.then((d) => d.posts[0].media.forEach((m) => { if (m.path && !isVid(m)) new Image().src = m.path; }))
    .catch(() => { if (ahead === next) ahead = null; });
}
function takePost(id) {
  const a = ahead;
  ahead = null;
  return a && a.id === id && Date.now() - a.at < 60000 ? a.data : fetchPost(id);
}

async function showPost(id) {
  const dlg = $("preview"), body = $("preview-body"), nav = page.nav, seq = ++page.seq;
  const only = (node) => { page.data = null; body.replaceChildren(header(), node); };
  const wait = setTimeout(() => only(el("div", "pg-wait")), 150);
  try {
    const data = await takePost(id);
    if (seq !== page.seq) return;
    if (!(data.posts || []).length) throw new Error(T.missing);
    Object.assign(page, { data, i: 0, tz: data.timezone || "UTC" });
  } catch (e) {
    if (seq !== page.seq) return;
    if (e.status === 401) { dlg.close(); return showLogin(); }
    return only(el("p", "pv-err pg-err", `${T.load}: ${e.message}`));
  } finally { clearTimeout(wait); }
  draw();

  if (!nav.list[nav.i].group) { // opened from a link: the posts around it, by date
    const p = page.data.posts[0].post, when = p.published_at || p.scheduled_at || p.planned_at;
    nav.list[nav.i].group = p.group_id;
    if (when) nav.ends = { "-1": new Date(when), 1: new Date(when) };
  }
  await Promise.all([-1, 1].filter((d) => !nav.list[nav.i + d]).map((d) => lookFurther(nav, d)));
  if (seq !== page.seq) return;
  markSteps();
  const next = nav.list[nav.i + 1];
  if (next) loadAhead(next.id);
}

// ---------- the page ----------

function draw() {
  const pp = shown(), body = $("preview-body");
  page.media = pp.part_media ? pp.part_media.flat() : pp.media;
  page.sizes = [];
  page.pager = pager(page.media.length);
  page.short = false;
  body.replaceChildren(header(), stage(pp), dataPanel(pp), decision(pp));
  body.scrollTop = 0;
  fitStage();
  measure(pp);
}

// refresh shows the group as it is now. The slides and the phone only move when the post itself changed.
function refresh(data) {
  const order = page.data.posts.map((x) => x.post.id), before = shown();
  data.posts.sort((a, b) => order.indexOf(a.post.id) - order.indexOf(b.post.id));
  page.data = data;
  page.i = Math.max(0, data.posts.findIndex((x) => x.post.id === before.post.id));
  if (content(before) !== content(shown())) return draw();
  const body = $("preview-body");
  for (const [cls, make] of [["pg-head", header], ["pg-data", dataPanel], ["pg-decide", decision]]) body.querySelector("." + cls).replaceWith(make(shown()));
  fitStage();
}

const content = (pp) => JSON.stringify([pp.title, pp.texts, pp.media, pp.part_media, pp.document, pp.post.options, whenText(pp.post)]);

// Back in this window: the post may have been edited meanwhile.
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !page.data || document.querySelector(".pg-when")) return;
  const seq = page.seq, data = await fetchPost(shown().post.id).catch(() => null);
  if (data && seq === page.seq) refresh(data);
});

function header() {
  const bar = el("header", "pg-head"), tabs = el("div", "pg-tabs"), acts = el("div", "pv-actions");
  tabs.setAttribute("role", "tablist");
  ((page.data && page.data.posts) || []).forEach((pp, i) => {
    const net = { provider: provider(pp) };
    const b = el("button", "pg-acc" + (pp.problems.length ? " bad" : ""));
    b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", i === page.i);
    b.title = `${accountName(pp)} · ${NET_NAMES[net.provider] || net.provider}`;
    const pic = el("span", "acc-pic"), badge = el("span", "acc-net");
    if (pp.account_avatar) {
      const img = el("img"); img.src = pp.account_avatar; img.alt = "";
      img.addEventListener("error", () => img.remove(), { once: true });
      pic.append(img);
    }
    badge.style.color = netColor(net); badge.append(netIcon(net));
    pic.append(badge);
    b.append(pic, el("b", "", accountName(pp)));
    b.addEventListener("click", () => { if (i !== page.i) { page.i = i; page.seq++; draw(); } });
    tabs.append(b);
  });
  acts.append(iconBtn(UP_ICON, PT.prevPost, () => stepPost(-1), "icon pg-step"), iconBtn(DOWN_ICON, PT.nextPost, () => stepPost(1), "icon pg-step"),
    iconBtn(CLOSE_ICON, T.close, () => $("preview").close()));
  bar.append(tabs, acts);
  markSteps(bar);
  return bar;
}
function markSteps(bar = document.querySelector(".pg-head")) {
  const { list, i } = page.nav, [prev, next] = bar.querySelectorAll(".pg-step");
  prev.disabled = !list[i - 1]; next.disabled = !list[i + 1];
}

// ---------- the slides and the phone ----------

// Media to swipe one by one: every slide fills the screen, the phone comes below. Otherwise they sit side by side.
const swiped = (pp) => page.media.length > 1 && !pp.part_media && (["tiktok", "instagram", "threads"].includes(provider(pp)) || !!pp.document);

function stage(pp) {
  const box = el("div", "pg-stage" + (swiped(pp) ? " stack" : ""));
  const c = postContext(pp, page.tz, pp.part_media ? pager(pp.media.length) : page.pager, page.short);
  if (!c) { box.append(article(pp)); return box; }
  const n = page.media.length;
  if (n > 1 || (n && !c.full)) box.append(sheet());
  const seat = el("section", "pg-phone");
  if (mobile.matches) seat.append(drawPost(c)); // the screen is the phone
  else {
    const room = el("div", "ph-fit");
    room.append(phone(c));
    seat.append(...(swiped(pp) ? [arrow(page.pager, -1), room, arrow(page.pager, 1)] : [room]));
  }
  box.append(seat);
  return box;
}

function arrow(pg, dir) {
  const b = iconBtn(dir < 0 ? LEFT_ICON : RIGHT_ICON, dir < 0 ? PT.prevSlide : PT.nextSlide, () => pg.go(pg.i + dir), "pg-arrow " + (dir < 0 ? "prev" : "next"));
  const mark = () => { b.disabled = pg.i + dir < 0 || pg.i + dir >= pg.n; };
  pg.on(mark); mark();
  return b;
}

// The slideshow already cut: every slide at once, as large as the screen allows. A click opens it full size.
function sheet() {
  const box = el("section", "pg-sheet"), pg = page.pager;
  page.media.forEach((m, i) => {
    const b = el("button", "tile" + (i === pg.i ? " on" : ""));
    b.type = "button"; b.setAttribute("aria-label", `${i + 1}/${pg.n}`);
    const pic = media(m);
    b.append(pic);
    if (pic.tagName === "VIDEO") { pic.loop = false; b.append(playBadge()); }
    if (pg.n > 1) b.append(el("span", "num", String(i + 1)));
    b.addEventListener("click", () => { pg.go(i); openViewer(); });
    box.append(b);
  });
  pg.on((i) => [...box.children].forEach((x, j) => x.classList.toggle("on", i === j)));
  return box;
}

// An article, or a network without a mockup: the media and the text in reading order.
function article(pp) {
  const doc = el("article", "pg-doc");
  page.media.forEach((m) => { const n = media(m); if (n.tagName === "VIDEO") n.controls = true; doc.append(n); });
  if (pp.title) doc.append(el("h1", "", pp.title.text));
  pp.texts.forEach((t) => doc.append(el("div", "pg-text", t.text)));
  return doc;
}

// fitStage gives the phone its scale, and the slides the largest height at which they all show, in rows.
function fitStage() {
  const box = document.querySelector(".pg-stage");
  if (!box) return;
  if (mobile.matches) { // what the two bars leave to a full-screen post
    const bars = [".pg-head", ".pg-decide"].reduce((h, x) => h + document.querySelector(x).offsetHeight, 0);
    box.style.setProperty("--bars", bars + "px");
  }
  const W = box.clientWidth, H = box.clientHeight, stack = box.classList.contains("stack");
  const k = Math.max(0.5, Math.min(1.3, (H - 44) / 876, (W - (stack ? 190 : 48)) / 417));
  box.style.setProperty("--k", k.toFixed(4));
  box.style.setProperty("--h", H + "px");
  const tiles = box.querySelector(".pg-sheet");
  if (!tiles) return;
  const gap = 14, shapes = page.media.map((_, i) => shape(i));
  const w = stack ? W - 56 : W - 417 * k - 130, h = H - (stack ? 84 : 56); // under the slides, the phone peeks out
  const fits = (t) => {
    let rows = 1, x = 0;
    for (const r of shapes) {
      if (r * t > w) return false;
      if (x && x + gap + r * t > w) { rows++; x = 0; }
      x += (x && gap) + r * t;
    }
    return rows * (t + gap) - gap <= h;
  };
  let t = h;
  while (t > 120 && !fits(t)) t -= 2;
  tiles.hidden = !stack && w < 260 && !mobile.matches;
  tiles.style.setProperty("--w", w + 1 + "px");
  tiles.style.setProperty("--t", t + "px");
  [...tiles.children].forEach((x, i) => x.style.setProperty("--r", shapes[i]));
}
addEventListener("resize", fitStage);

// The shape of a slide: its own, or the usual one of the network until the file is read.
function shape(i) {
  const s = page.sizes[i] || page.sizes.find(Boolean);
  return Math.min(2.4, Math.max(0.42, s ? s.w / s.h : provider(shown()) === "tiktok" ? 9 / 16 : 4 / 5));
}

// measure reads the real size and length of every file, then updates what depends on them.
async function measure(pp) {
  const seq = page.seq;
  const sizes = await Promise.all(page.media.map((m) => new Promise((ok) => {
    if (m.missing) return ok(null);
    const n = isVid(m) ? el("video") : new Image();
    n.addEventListener("error", () => ok(null));
    n.addEventListener("load", () => ok({ w: n.naturalWidth, h: n.naturalHeight }));
    n.addEventListener("loadedmetadata", () => ok(n.videoWidth ? { w: n.videoWidth, h: n.videoHeight, s: n.duration } : null));
    if (isVid(m)) n.preload = "metadata";
    n.src = m.path;
  })));
  if (seq !== page.seq) return;
  page.sizes = sizes;
  // A vertical YouTube video is a Short, even when its options do not say so.
  if (provider(pp) === "youtube" && sizes[0] && sizes[0].w < sizes[0].h) {
    page.short = true;
    document.querySelector(".pg-stage").replaceWith(stage(pp));
  }
  document.querySelector(".pg-facts").replaceWith(factList(shown()));
  fitStage();
}

// ---------- full-size slides ----------

function openViewer() {
  const pg = page.pager, box = el("div", "vw"), track = el("div", "track vw-track");
  page.media.forEach((m, i) => {
    const s = el("div", "vw-slide"), n = media(m);
    s.style.setProperty("--r", shape(i));
    if (n.tagName === "VIDEO") n.controls = true;
    s.append(n);
    s.addEventListener("click", (e) => { if (e.target === s) closeViewer(); });
    track.append(s);
  });
  const top = el("div", "vw-top"), get = el("a", "icon");
  get.title = PT.download; get.setAttribute("aria-label", PT.download); get.append(svg(G.download));
  const aim = () => { const m = page.media[pg.i]; get.hidden = !m.path; get.href = m.path || ""; get.download = m.filename || ""; };
  aim();
  if (pg.n > 1) top.append(counterOf(pg, "vw-count", " / "));
  top.append(get, iconBtn(CLOSE_ICON, T.close, closeViewer));
  box.append(track, top);
  $("preview").append(box);
  if (pg.n < 2) return;

  pg.on(aim);
  const show = swipeable(track, pg);
  show(pg.i, false);
  box.append(arrow(pg, -1), arrow(pg, 1));
  let last = 0; // a mouse wheel moves one slide at a time
  box.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    if (Date.now() - last < 260 || Math.abs(e.deltaY) < 8) return;
    last = Date.now();
    pg.go(pg.i + Math.sign(e.deltaY));
  }, { passive: false });
}
function closeViewer() {
  const v = document.querySelector(".vw");
  if (v) v.remove();
  return !!v;
}

document.addEventListener("keydown", (e) => {
  if (!page.data) return;
  if (e.key === "Escape") { if (closeViewer()) e.preventDefault(); return; } // Escape again closes the page
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA|VIDEO)$/.test(e.target.tagName)) return;
  const slide = { ArrowLeft: -1, ArrowRight: 1 }[e.key], post = { k: -1, j: 1 }[e.key];
  if (slide && page.media.length > 1) { e.preventDefault(); page.pager.go(page.pager.i + slide); }
  if (post && !document.querySelector(".vw")) stepPost(post);
});
mobile.addEventListener("change", () => { if (page.data) { closeViewer(); draw(); } });

// ---------- texts to copy ----------

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* not a secure context, or denied */ }
  const ta = el("textarea");
  ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
  $("preview").append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* old browser */ }
  ta.remove();
  return ok;
}

// A copy button: an icon beside a text, or an icon with its label.
function copyBtn(text, label) {
  const b = el("button", "cp-btn"); b.type = "button";
  const face = (d, said, cls = "") => {
    b.className = "cp-btn" + cls;
    b.replaceChildren(svg(d));
    if (said) b.append(el("span", "", said)); else { b.title = PT.copy; b.setAttribute("aria-label", PT.copy); }
  };
  face(COPY_ICON, label);
  let timer;
  b.addEventListener("click", async () => {
    clearTimeout(timer);
    if (await copyText(text)) face(CHECK_ICON, PT.copied, " done"); else face(WARN_ICON, PT.copyFail, " fail");
    timer = setTimeout(() => face(COPY_ICON, label), 1600);
  });
  return b;
}

const HASHTAG = /#[\p{L}\p{N}_]+/gu;
function hashtags(texts) {
  const seen = new Map();
  texts.forEach((t) => (t.match(HASHTAG) || []).forEach((h) => { if (!seen.has(h.toLowerCase())) seen.set(h.toLowerCase(), h); }));
  return [...seen.values()];
}

function textBlock(name, t, live, cls = "") {
  const box = el("section", "pg-block " + cls), top = el("div", "pg-label"), body = el("div", "pg-text");
  top.append(el("span", "", name));
  // The count matters before publishing, near the limit.
  if (!live && t.limit && t.count >= t.limit * 0.8) top.append(el("span", "count" + (t.count > t.limit ? " over" : ""), `${t.count}/${t.limit}`));
  top.append(copyBtn(t.text));
  body.append(rich(t.text, true));
  box.append(top, body);
  return box;
}

// ---------- everything to know before it goes out ----------

function dataPanel(pp) {
  const box = el("aside", "pg-data"), p = pp.post, o = p.options || {}, live = p.status === "published";
  if (p.error) box.append(el("p", "pv-err", p.error));
  if (pp.problems.length) {
    const ul = el("ul", "pv-problems");
    pp.problems.forEach((x) => ul.append(el("li", "", x)));
    box.append(ul);
  }
  const st = statsRow(pp.stats);
  if (st) box.append(st);

  const title = pp.title && pp.title.text.trim() ? pp.title : null;
  const texts = pp.texts.filter((t) => t.text.trim());
  // TikTok's inbox takes the video file only: its caption never gets there.
  if (!live && texts.length && provider(pp) === "tiktok" && o.posting_mode === "inbox" && !pp.title) box.append(el("p", "cp-note", PT.inboxVideo));
  if (title) box.append(textBlock(PT.label.title, title, live, "big"));
  texts.forEach((t) => {
    const same = texts.filter((x) => x.label === t.label);
    box.append(textBlock((PT.label[t.label] || t.label) + (same.length > 1 ? ` ${same.indexOf(t) + 1}` : ""), t, live));
  });
  if (Array.isArray(o.tags) && o.tags.length) box.append(textBlock(PT.label.tags, { text: o.tags.join(", ") }, live));

  const all = [title, ...texts].filter(Boolean).map((t) => t.text), tags = hashtags(texts.map((t) => t.text));
  if (all.length > 1 || tags.length) {
    const row = el("div", "pg-copies");
    if (all.length > 1) row.append(copyBtn(all.join("\n\n"), PT.copyAll));
    if (tags.length) row.append(copyBtn(tags.join(" "), PT.hashtags(tags.length)));
    box.append(row);
  }
  box.append(factList(pp));
  return box;
}

function statsRow(st) {
  if (!st) return null;
  const row = el("div", "stats");
  for (const [k, icon] of [["views", EYE_ICON], ["likes", HEART_ICON], ["comments", COMMENT_ICON], ["shares", SHARE_ICON], ["saves", SAVE_ICON]]) {
    if (st[k] === undefined) continue;
    const s = el("span", "stat");
    s.append(svg(icon), el("b", "", fCompact.format(st[k])));
    row.append(s);
  }
  if (st.engagement_rate) row.append(el("span", "stat rate", new Intl.NumberFormat(L, { style: "percent", maximumFractionDigits: 1 }).format(st.engagement_rate)));
  return row.childElementCount ? row : null;
}

// What the network gets besides the texts: the files, then the options that have an effect.
function factList(pp) {
  const dl = el("dl", "pg-facts");
  const put = (k, v, warn) => { if (v !== undefined && v !== null && v !== "") dl.append(el("dt", "", k), el("dd", warn ? "warn-text" : "", v)); };
  const F = PT.fact, V = (x) => PT.value[x] || String(x), yes = (x) => (x ? PT.yes : PT.no);
  const o = pp.post.options || {}, prov = provider(pp), n = page.media.length;

  const c = postContext(pp, page.tz, page.pager, page.short);
  if (c) put(F.kind, c.story ? "Story" : c.reel ? "Reel" : c.short ? "Short" : prov === "youtube" ? NT.video : "");
  const shapes = [...new Set(page.sizes.filter(Boolean).map((s) => `${s.w}×${s.h}`))];
  const mixed = shapes.length > 1 && swiped(pp); // the network crops them, or adds bars
  if (n) put(F.format, [n > 1 && (swiped(pp) ? PT.slides(n) : PT.files(n)), mixed ? PT.mixed : shapes.length === 1 && shapes[0]].filter(Boolean).join(" · "), mixed);
  const secs = n === 1 && page.sizes[0] && page.sizes[0].s;
  if (secs) put(F.length, `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`);

  const seen = new Set(["title", "tags", "kind", "media_type", "reel", "shorts", "alt", "document_title", "images_as_document", "duration_sec", "max_chars", "thread_root"]);
  const opt = (k) => { seen.add(k); return o[k]; };
  if (prov === "tiktok") {
    const inbox = opt("posting_mode") === "inbox", privacy = opt("privacy_level"), cover = opt("photo_cover_index");
    // Interactions are off unless the post turns them on.
    const on = ["comment", "duet", "stitch"].filter((k) => opt("disable_" + k) === false && (k === "comment" || !pp.title));
    const [music, own, paid] = ["auto_add_music", "brand_organic_toggle", "brand_content_toggle"].map(opt);
    put(F.sending, V(inbox ? "inbox" : "direct"));
    if (!inbox) { // from the inbox, all of this is chosen in the app
      if (privacy) put(F.visibility, V(privacy));
      put(F.interactions, on.map(V).join(", ") || PT.none);
      if (pp.title) put(F.music, yes(music));
      if (own || paid) put(F.brand, [own && V("own"), paid && V("paid")].filter(Boolean).join(", "));
    }
    if (cover > 0) put(F.cover, `${V("slide")} ${cover + 1}`);
    if (opt("is_aigc")) put(F.ai, PT.yes);
  } else if (prov === "youtube") {
    put(F.visibility, V(String(opt("privacy_status") || "public").toLowerCase()));
    if (opt("made_for_kids")) put(F.kids, PT.yes);
  } else if (prov === "instagram") {
    const how = opt("trial_graduation"), who = opt("collaborators");
    if (opt("trial_reel")) put(F.trial, V(how || "MANUAL"));
    if (who) put(F.collab, [].concat(who).map(at).join(", "));
  } else if (prov === "threads") {
    const who = opt("reply_control");
    put(F.topic, opt("topic_tag"));
    if (who) put(F.replies, V(who));
    put(F.link, opt("link_attachment"));
  } else if (pp.document) put(F.document, pp.document.title);
  put(F.link, opt("link"));
  // Whatever else is set on the post, as it is.
  for (const [k, v] of Object.entries(o)) {
    if (!seen.has(k) && v !== null) put(k.replace(/_/g, " "), typeof v === "boolean" ? yes(v) : typeof v === "object" ? JSON.stringify(v) : String(v));
  }
  return dl;
}

// ---------- the decision ----------

const dueLater = (iso) => !!iso && new Date(iso) > Date.now();
const canGo = (pp) => pp.post.status === "draft" && !pp.problems.length;

function whenText(p) {
  const at = p.status === "draft" ? p.planned_at : p.status === "published" ? p.published_at : p.scheduled_at;
  return at ? fmtIn(page.tz, new Date(at), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : T.noDate;
}

function decision(pp) {
  const box = el("footer", "pg-decide"), p = pp.post, bad = pp.problems.length, planned = dueLater(p.planned_at);
  const [cls, icon, text] = p.status === "failed" ? ["bad", WARN_ICON, PT.failed]
    : p.status === "published" ? ["ok", CHECK_ICON, PT.published]
    : p.status === "publishing" ? ["", null, PT.publishing]
    : bad ? ["warn-text", WARN_ICON, PT.fix(bad)]
    : p.status === "scheduled" ? ["ok", CHECK_ICON, PT.scheduled]
    : planned ? ["ok", CHECK_ICON, `${PT.draft} · ${PT.ready}`] : ["", null, `${PT.draft} · ${PT.toDate}`];
  const said = el("div", "pg-state"), line = el("span", cls), acts = el("div", "pg-btns");
  if (icon) line.append(svg(icon));
  line.append(text);
  said.append(el("b", "", whenText(p)), line);
  box.append(said, acts);

  const btn = (label, cls, fn) => { const b = el("button", "pg-btn " + cls, label); b.type = "button"; b.addEventListener("click", () => fn(b)); acts.append(b); return b; };
  const link = p.remote_url && safeURL(p.remote_url);
  if (link) {
    const a = el("a", "pg-btn", PT.see); a.href = link; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.append(svg(EXT_ICON));
    acts.append(a);
  }
  if (!state.me || !state.me.approve) return box; // editors and viewers only read
  // "seen": only the version on screen can be approved.
  const post = (x, what, body) => api(`posts/${encodeURIComponent(x.post.id)}/${what}`, { method: "POST", body: { seen: x.post.updated_at, ...body } });
  if (p.status === "scheduled") btn(PT.hold, "", (b) => decide(b, () => post(pp, "draft")));
  if (p.status !== "draft") return box;
  if (!planned) {
    btn(PT.schedule, "go", () => box.replaceChildren(dateForm(pp, (at) => post(pp, "approve", { at })))).disabled = !canGo(pp);
    return box;
  }
  const ready = page.data.posts.filter((x) => canGo(x) && dueLater(x.post.planned_at));
  if (ready.length > 1) btn(PT.approveAll(ready.length), "", (b) => decide(b, async () => { let data; for (const x of ready) data = await post(x, "approve"); return data; }));
  btn(PT.approve, "go", (b) => decide(b, () => post(pp, "approve"))).disabled = !canGo(pp);
  return box;
}

// A draft without a date to come: pick one, or publish right away.
function dateForm(pp, approve) {
  const form = el("form", "pg-when"), input = el("input"), now = el("button", "pg-btn", PT.now), go = el("button", "pg-btn go", PT.schedule);
  input.type = "datetime-local"; input.required = true; input.setAttribute("aria-label", PT.date);
  now.type = "button"; go.type = "submit";
  form.addEventListener("submit", (e) => { e.preventDefault(); decide(go, () => approve(zoned(input.value, page.tz))); });
  now.addEventListener("click", () => { if (confirm(PT.askNow(`${NET_NAMES[provider(pp)] || provider(pp)} (${accountName(pp)})`))) decide(now, () => approve("now")); });
  form.append(input, now, go);
  return form;
}

// zoned reads a wall-clock time ("2026-01-24T20:30") in a time zone.
function zoned(value, tz) {
  const want = Date.parse(value + "Z");
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  const wall = (t) => { const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
  let t = want;
  for (let i = 0; i < 2; i++) t += want - wall(t); // twice: the first guess may fall across a clock change
  return new Date(t).toISOString();
}

async function decide(b, call) {
  const seq = page.seq, id = shown().post.id;
  b.disabled = true;
  let data;
  try {
    data = await call();
  } catch (e) {
    if (e.status === 401) { $("preview").close(); return showLogin(); }
    alert(e.status === 412 ? PT.changed : e.message);
    data = await fetchPost(id).catch(() => null); // where the post stands now
    b.disabled = false;
  }
  if (data && seq === page.seq) { refresh(data); followUp(seq); }
  state.loadedFrom = null; // the calendar and the drafts behind follow
  load(); loadDrafts();
}

// followUp waits two minutes for the outcome of a post that goes out now.
function followUp(seq, left = 24) {
  const p = shown().post;
  if (!left || !(p.status === "publishing" || (p.status === "scheduled" && !dueLater(p.scheduled_at)))) return;
  setTimeout(async () => {
    if (seq !== page.seq) return;
    const data = await fetchPost(p.id).catch(() => null);
    if (seq !== page.seq) return;
    if (data) refresh(data);
    followUp(seq, left - 1);
  }, 5000);
}
