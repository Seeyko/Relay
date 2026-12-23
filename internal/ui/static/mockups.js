"use strict";
// Network mockups: the preview drawn like the real post in each network's app (2026 layouts, light and dark),
// either alone (drawPost: a real phone's screen is the frame) or in a phone, inside the app (phone).
// Visual reference only, no code copied: Postiz provider previews (AGPL-3.0) and Mixpost PostPreview
// components (MIT). Built with DOM APIs and textContent only, like the rest of the dashboard.
// Uses the helpers, the icons and the dates of app.js.

const NT = FR
  ? { more: "plus", seeMore: "Voir plus", like: "J'aime", comment: "Commenter", share: "Partager", repost: "Republier",
      send: "Envoyer", comments: "commentaires", shares: "partages", reposts: "republications", followers: "abonnés",
      subscribe: "S'abonner", views: "vues", save: "Enregistrer", remix: "Remixer",
      download: "Télécharger", dislike: "Je n'aime pas", follow: "Suivre", reels: "Reels", audio: "Son original",
      sound: "son original", following: "Abonnements", forYou: "Pour toi", sendMsg: "Envoyer un message",
      viewAll: (n) => `Afficher les ${n} commentaires`, author: "Auteur", reply: "Répondre", shorts: "Shorts",
      explore: "Explorer", home: "Accueil", friends: "Amis", inbox: "Messages", me: "Profil", subs: "Abonnements", you: "Vous",
      forYouX: "Pour vous", video: "Vidéo", market: "Marketplace", notifs: "Notifications", menu: "Menu", network: "Réseau",
      jobs: "Offres", search: "Rechercher" }
  : { more: "more", seeMore: "See more", like: "Like", comment: "Comment", share: "Share", repost: "Repost",
      send: "Send", comments: "comments", shares: "shares", reposts: "reposts", followers: "followers",
      subscribe: "Subscribe", views: "views", save: "Save", remix: "Remix",
      download: "Download", dislike: "Dislike", follow: "Follow", reels: "Reels", audio: "Original audio",
      sound: "original sound", following: "Following", forYou: "For You", sendMsg: "Send message",
      viewAll: (n) => `View all ${n} comments`, author: "Author", reply: "Reply", shorts: "Shorts",
      explore: "Explore", home: "Home", friends: "Friends", inbox: "Inbox", me: "Profile", subs: "Subscriptions", you: "You",
      forYouX: "For you", video: "Video", market: "Marketplace", notifs: "Notifications", menu: "Menu", network: "My Network",
      jobs: "Jobs", search: "Search" };

// 24×24 glyphs. Stroked unless drawn with filled: true.
const G = {
  more: "M5 12h.01M12 12h.01M19 12h.01",
  moreV: "M12 5h.01M12 12h.01M12 19h.01",
  close: "M6 6l12 12M18 6L6 18",
  heart: "M12 20.3C12 20.3 3 14.9 3 8.9 3 6.1 5.2 4 7.9 4c1.7 0 3.2.9 4.1 2.2C12.9 4.9 14.4 4 16.1 4 18.8 4 21 6.1 21 8.9c0 6-9 11.4-9 11.4z",
  bubble: "M20.6 16.9A9.2 9.2 0 1 0 16.9 20.6L21.4 21.4z",
  xReply: "M3.5 11.2c0-3.9 3.2-7 7.1-7h2.7a7.2 7.2 0 0 1 .2 14.4l-6.2 3.3v-3.7a7.1 7.1 0 0 1-3.8-7z",
  xRepost: "M4.5 8.5L7.5 5.5 10.5 8.5M7.5 6v9.5a3 3 0 0 0 3 3H14M19.5 15.5l-3 3-3-3M16.5 18V8.5a3 3 0 0 0-3-3H10",
  xViews: "M4.5 20v-6M9.5 20V5M14.5 20v-9M19.5 20v-12",
  bookmark: "M6.5 3.5h11v17l-5.5-4-5.5 4z",
  upload: "M12 3.5V15M7.5 8L12 3.5 16.5 8M4.5 14v4.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V14",
  plane: "M21.5 2.5L2.5 9.3l7.7 3.2 3.2 7.7zM10.2 12.5l11.3-10",
  repost: "M17 2.5l3 3-3 3M4 11.5V9.5a4 4 0 0 1 4-4h12M7 21.5l-3-3 3-3M20 12.5v2a4 4 0 0 1-4 4H4",
  thumb: "M7 10.5v10H3.5v-10zM7 10.5l4.2-7.5c1.6 0 2.8 1.3 2.8 2.9v3.6h5.4a2 2 0 0 1 2 2.3l-1.3 6.9a2.2 2.2 0 0 1-2.2 1.8H7",
  thumbDown: "M17 13.5v-10h3.5v10zM17 13.5l-4.2 7.5c-1.6 0-2.8-1.3-2.8-2.9v-3.6H4.6a2 2 0 0 1-2-2.3l1.3-6.9A2.2 2.2 0 0 1 6.1 3.5H17",
  fbComment: "M12 3.5c5 0 9 3.6 9 8s-4 8-9 8c-1.3 0-2.5-.2-3.6-.7L3.5 20.5l1.4-4.3A7.5 7.5 0 0 1 3 11.5c0-4.4 4-8 9-8z",
  fbShare: "M13.5 4.5l7.5 7-7.5 7v-4c-4.9 0-8.3 1.4-10.5 4.6.8-4.9 3.7-9.4 10.5-10.3z",
  liComment: "M4 4.5h16v11.5H9.5L4 20.5z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3z",
  music: "M9 18V5.5l11-2V16M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  search: "M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20.5 20.5l-5-5",
  camera: "M3.5 7.5h3.5l2-3h6l2 3h3.5v12h-17zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  chevron: "M6 9l6 6 6-6",
  play: "M8 5v14l11-7z",
  plus: "M12 6v12M6 12h12",
  remix: "M4 7h9a4 4 0 0 1 0 8H8M7 12l-3 3 3 3M20 17h-3",
  saveList: "M3.5 6h12M3.5 11.5h12M3.5 17h7M18 13.5v7M14.5 17h7",
  download: "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14",
  ttComment: "M12 3C6.8 3 2.5 6.6 2.5 11.1c0 2.6 1.4 4.9 3.6 6.4L5.4 21.5l4.4-2.3c.7.1 1.4.2 2.2.2 5.2 0 9.5-3.6 9.5-8.1S17.2 3 12 3zM7.5 12.4a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z",
  ttShare: "M13.5 3.5L22 11.4l-8.5 7.9v-4.6c-5.3 0-8.8 1.5-11.5 5.3.9-5.7 4.4-10.6 11.5-11.6z",
  ytShare: "M14 5l7 6.5-7 6.5v-4c-5 0-8.2 1.4-10.5 4.5C4.4 13.8 7.4 9.6 14 9z",
  // the apps' own bars
  home: "M3.5 10.6L12 3.6l8.5 7v8.9a1.2 1.2 0 0 1-1.2 1.2h-4.8v-6h-5v6H4.7a1.2 1.2 0 0 1-1.2-1.2z",
  people: "M9 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM2.5 19.5c.4-3.3 3-5.4 6.5-5.4s6.1 2.1 6.5 5.4zM16.3 5a3.3 3.3 0 0 1 0 6.2M18 14.6c2 .7 3.2 2.4 3.5 4.9",
  chat: "M4.5 4.5h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H13l-4.5 3.4v-3.4h-4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM8 9.3h8M8 12.9h5",
  person: "M12 11.8a4.1 4.1 0 1 0 0-8.2 4.1 4.1 0 0 0 0 8.2zM4 20.5c.6-3.9 3.8-6 8-6s7.4 2.1 8 6z",
  reels: "M7 3.5h10a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5zM3.5 8.2h17M8.2 3.5l2.6 4.7M13.6 3.5l2.6 4.7M10.3 11.4v5.2l4.4-2.6z",
  bell: "M6 16.8V11a6 6 0 0 1 12 0v5.8l1.4 1.9H4.6zM10 21h4",
  mail: "M4.5 5.5h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM3.8 7.2L12 13l8.2-5.8",
  tv: "M4 6h16v11.5H4zM8.5 20.5h7M9 3l3 3 3-3",
  subs: "M4.5 9h15v11h-15zM6.5 6h11M8.5 3.2h7M10.4 12v5l4.2-2.5z",
  shop: "M4.5 8.5h15l-1 12h-13zM8.5 8.5a3.5 3.5 0 0 1 7 0",
  menu: "M4 6.5h16M4 12h16M4 17.5h16",
  bag: "M3.5 8h17v11.5h-17zM8.5 8V4.8h7V8M3.5 12.8h17",
  spark: "M12 3.5l1.9 6.6 6.6 1.9-6.6 1.9L12 20.5l-1.9-6.6L3.5 12l6.6-1.9z",
  watch: "M4 5h16v12H4zM8.5 20.5h7M10.3 8.3v5.4l4.6-2.7z",
  live: "M4 7.5h16v11H4zM8.5 3.5l3.5 4 3.5-4",
};

// ---------- small helpers ----------

function ic(d, cls, filled) {
  const s = svg(d, { filled, evenodd: filled });
  if (cls) s.setAttribute("class", cls);
  return s;
}
const isVid = (m) => (m.mime || "").startsWith("video/");
const num = (v) => (v > 0 ? fCompact.format(v) : "");
const at = (h) => "@" + String(h || "").replace(/^@+/, "");
const bare = (h) => String(h || "").replace(/^@+/, "");

function hueOf(s) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)) % 360;
  return h;
}
// The account's profile picture (c.av, a /media/ path), or the first letter of its name on a colored
// circle when Relay has none or the image does not load. "sq" draws it square-rounded (LinkedIn Page logos).
function avatar(c, size, cls) {
  const a = el("span", "nw-av" + (cls ? " " + cls : ""));
  a.style.setProperty("--s", size + "px");
  // One color per brand whatever the network spells it: "Ride My Park", "RideMyPark", "@ridemypark".
  a.style.setProperty("--h", String(hueOf((c.name || c.handle || "?").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))));
  const letter = () => { a.classList.remove("pic"); a.textContent = Array.from((c.name || c.handle || "?").trim())[0].toUpperCase(); };
  a.setAttribute("aria-hidden", "true");
  if (!c.av) { letter(); return a; }
  const i = el("img");
  i.alt = ""; i.decoding = "async"; i.draggable = false;
  i.addEventListener("error", letter, { once: true });
  i.src = c.av;
  a.classList.add("pic");
  a.append(i);
  return a;
}

// Hashtags, mentions and links in the network's link color. URLs are shortened like the apps do.
const TOKENS = /(https?:\/\/[^\s<>"]+|(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+|(?<![\p{L}\p{N}_.])@[\p{L}\p{N}_.]*[\p{L}\p{N}_])/gu;
function shortURL(u) {
  const s = u.replace(/^https?:\/\/(www\.)?/, "");
  return s.length > 26 ? s.slice(0, 25) + "…" : s;
}
function rich(text, wholeURLs) {
  const f = document.createDocumentFragment();
  let last = 0;
  for (const m of text.matchAll(TOKENS)) {
    let tok = m[0];
    if (tok.startsWith("http")) tok = tok.replace(/[.,;:!?)\]'"»]+$/, "");
    if (m.index > last) f.append(text.slice(last, m.index));
    f.append(el("span", "lk", tok.startsWith("http") && !wholeURLs ? shortURL(tok) : tok));
    last = m.index + tok.length;
  }
  f.append(text.slice(last));
  return f;
}

// Where the "more" cut falls: the fold, the line break that ends the visible lines, or the last space near it.
function cutAt(text, fold, lines = 1) {
  const chars = Array.from(text);
  let cut = fold || 0;
  let nl = -1;
  for (let k = 0; k < lines; k++) { nl = chars.indexOf("\n", nl + 1); if (nl < 0) break; }
  if (cut && nl >= 0 && nl < cut) cut = nl;
  if (cut >= chars.length) return 0;
  if (cut && cut === fold) {
    const sp = chars.slice(0, cut).lastIndexOf(" ");
    if (sp > cut - 25) cut = sp;
  }
  return cut;
}

// Text with the network's "more" cut. lead() returns a node shown before the text (Instagram's handle).
function folded(text, { cls, fold, more, lead, ell = "…", lines = 1 }) {
  const box = el("div", cls);
  const fill = (s) => {
    box.replaceChildren();
    if (lead) box.append(lead(), " ");
    box.append(rich(s));
  };
  const cut = cutAt(text || "", fold, lines);
  if (!cut) { fill(text || ""); return box; }
  fill(Array.from(text).slice(0, cut).join("").trimEnd());
  const b = el("button", "nw-more", more);
  b.type = "button";
  b.addEventListener("click", (e) => { e.stopPropagation(); fill(text); });
  box.append(ell, b);
  return box;
}

// One media file. Videos show their first frame and play on tap, with their sound.
function media(m) {
  if (m.missing) return el("div", "nw-missing", T.missing);
  if (isVid(m)) {
    const v = el("video");
    v.src = m.path + "#t=0.1"; v.loop = true; v.playsInline = true; v.preload = "metadata";
    v.addEventListener("click", (e) => { e.stopPropagation(); v.paused ? v.play().catch(() => {}) : v.pause(); });
    return v;
  }
  const i = el("img");
  i.src = m.path; i.alt = ""; i.decoding = "async"; i.draggable = false;
  return i;
}
function natural(node, cb) {
  if (node.tagName === "IMG") {
    if (node.complete && node.naturalWidth) cb(node.naturalWidth / node.naturalHeight);
    else node.addEventListener("load", () => node.naturalWidth && cb(node.naturalWidth / node.naturalHeight), { once: true });
  } else if (node.tagName === "VIDEO") {
    node.addEventListener("loadedmetadata", () => node.videoWidth && cb(node.videoWidth / node.videoHeight), { once: true });
  }
}
// Size a box to the media's own shape, within the network's allowed range.
function fit(box, node, min, max, initial) {
  box.style.aspectRatio = initial;
  natural(node, (r) => { box.style.aspectRatio = String(Math.min(max, Math.max(min, r))); });
}
function playBadge(cls) {
  const b = el("span", "nw-play " + (cls || ""));
  b.append(ic(G.play, "", true));
  return b;
}

// A full-screen video: the play badge while it is paused, and a bar to move through it.
function player(m) {
  const box = el("div", "nw-video");
  const v = media(m);
  box.append(v);
  if (v.tagName !== "VIDEO") return box;
  const seek = el("input", "nw-seek");
  seek.type = "range"; seek.min = 0; seek.max = 1000; seek.value = 0;
  seek.setAttribute("aria-label", NT.video);
  const mark = () => { const p = v.duration ? v.currentTime / v.duration : 0; seek.value = Math.round(p * 1000); seek.style.setProperty("--p", p * 100 + "%"); };
  v.addEventListener("timeupdate", mark);
  seek.addEventListener("input", () => { if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; mark(); });
  for (const ev of ["play", "pause"]) v.addEventListener(ev, () => box.classList.toggle("on", !v.paused));
  box.append(playBadge(), seek);
  return box;
}
// A 9:16 file fills the screen, a wider one shows whole, on black.
function fullScreen(m) {
  const n = isVid(m) ? player(m) : media(m), pic = n.querySelector("video") || n;
  natural(pic, (r) => { if (r > 0.65) pic.style.objectFit = "contain"; });
  return n;
}

// Grid of up to max cells; the last one says how many more there are.
function grid(c, cls, max) {
  const list = c.media.slice(0, max);
  const g = el("div", `${cls} n${list.length}`);
  list.forEach((m, i) => {
    const cell = el("div", "nw-cell");
    cell.append(media(m));
    if (isVid(m) || (c.video && list.length === 1)) cell.append(playBadge());
    if (i === max - 1 && c.media.length > max) cell.append(el("span", "nw-extra", "+" + (c.media.length - max)));
    g.append(cell);
  });
  return g;
}

// The media of thread part i: part 1 is c.media, the later parts carry theirs in the preview.
function partMedia(c, i) {
  if (i === 0) return c.media;
  const pm = c.pp.part_media && c.pp.part_media[i];
  return pm || (c.pp.texts[i] && c.pp.texts[i].media) || [];
}

// Parts 2..n of a Facebook or Instagram post: comments of the account under the post.
function metaComments(c, net) {
  const box = el("div", "mc-list mc-" + net);
  c.pp.texts.slice(1).forEach((t) => {
    const row = el("div", "mc-row");
    const col = el("div", "mc-col");
    const bubble = el("div", "mc-bubble");
    const who = net === "fb" ? c.name : bare(c.handle);
    if (net === "fb") {
      bubble.append(el("b", "mc-name", who), folded(t.text, { cls: "mc-text", fold: 0, more: NT.more }));
    } else {
      bubble.append(folded(t.text, { cls: "mc-text", fold: 0, more: NT.more, lead: () => el("b", "", who) }));
    }
    col.append(bubble, el("div", "mc-act", `${stamp(c, "compact")} · ${NT.reply}`));
    row.append(avatar(c, net === "fb" ? 32 : 28), col);
    box.append(row);
  });
  return box;
}

function action(d, label, cls, filled) {
  const a = el("span", "nw-act" + (cls ? " " + cls : ""));
  a.append(ic(d, "", filled));
  if (label) a.append(el("span", "", label));
  return a;
}

// ---------- slides ----------

const still = matchMedia("(prefers-reduced-motion: reduce)");

// pager is the current slide, shared by everything that shows the same media: the sheet of slides, the phone,
// the full-screen viewer. from says who moved.
function pager(n) {
  const subs = new Set();
  const pg = {
    n, i: 0,
    on(f) { subs.add(f); return () => subs.delete(f); },
    go(i, from) {
      i = Math.max(0, Math.min(n - 1, i));
      if (i === pg.i) return;
      pg.i = i;
      subs.forEach((f) => f(i, from));
    },
  };
  return pg;
}

// swipeable moves a row of slides one by one: fingers and trackpads scroll it natively, a mouse drags it, and it
// follows its pager (arrows, dots, keys).
function swipeable(track, pg) {
  const mid = (k) => { const s = track.children[k]; return s.offsetLeft + (s.offsetWidth - track.clientWidth) / 2; };
  const nearest = () => {
    let best = 0;
    for (let k = 1; k < pg.n; k++) if (Math.abs(mid(k) - track.scrollLeft) < Math.abs(mid(best) - track.scrollLeft)) best = k;
    return best;
  };
  let goal = null; // the slide asked for: the ones passed on the way there do not count
  const show = (i, smooth) => { goal = i; track.scrollTo({ left: mid(i), behavior: smooth && !still.matches ? "smooth" : "instant" }); };
  track.addEventListener("scroll", () => {
    const i = nearest();
    if (goal !== null && i !== goal) return;
    goal = null;
    pg.go(i, track);
  }, { passive: true });
  for (const ev of ["touchstart", "wheel"]) track.addEventListener(ev, () => { goal = null; }, { passive: true });
  pg.on((i, from) => { if (from !== track && track.isConnected) show(i, true); });

  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button) return;
    const scale = track.getBoundingClientRect().width / track.offsetWidth || 1; // the phone is drawn scaled
    const x0 = e.clientX, left0 = track.scrollLeft, i0 = pg.i;
    let moved = false;
    goal = null;
    const move = (ev) => {
      const dx = (ev.clientX - x0) / scale;
      if (!moved) {
        if (Math.abs(dx) < 5) return;
        moved = true;
        track.setPointerCapture(e.pointerId);
        track.classList.add("drag");
      }
      track.scrollLeft = left0 - dx;
    };
    const up = (ev) => {
      track.removeEventListener("pointermove", move);
      for (const n of ["pointerup", "pointercancel"]) track.removeEventListener(n, up);
      if (!moved) return;
      const dx = (ev.clientX - x0) / scale;
      let to = nearest();
      if (to === i0 && Math.abs(dx) > 40) to = Math.max(0, Math.min(pg.n - 1, i0 - Math.sign(dx)));
      pg.go(to, track);
      show(to, true);
      setTimeout(() => track.classList.remove("drag"), 450); // snapping back on would cut the glide short
      // A drag is not a tap: drop the click that ends it.
      const drop = (c) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener("click", drop, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", drop, { capture: true }), 0);
    };
    track.addEventListener("pointermove", move);
    for (const n of ["pointerup", "pointercancel"]) track.addEventListener(n, up);
  });
  return show;
}

function slides(list, cls, pg, draw = media) {
  const track = el("div", "track " + cls);
  list.forEach((m) => {
    const s = el("div", "nw-slide");
    s.append(draw(m));
    track.append(s);
  });
  if (list.length > 1) swipeable(track, pg);
  return track;
}

function dots(pg, cls) {
  const d = el("div", cls + (pg.n > 12 ? " many" : ""));
  for (let i = 0; i < pg.n; i++) {
    const b = el("button", i === pg.i ? "on" : "");
    b.type = "button"; b.setAttribute("aria-label", `${i + 1}/${pg.n}`);
    b.addEventListener("click", (e) => { e.stopPropagation(); pg.go(i); });
    d.append(b);
  }
  pg.on((i) => [...d.children].forEach((x, j) => x.classList.toggle("on", j === i)));
  return d;
}

// "3/10", kept up to date.
function counterOf(pg, cls, sep = "/") {
  const c = el("span", cls, `${pg.i + 1}${sep}${pg.n}`);
  pg.on((i) => { c.textContent = `${i + 1}${sep}${pg.n}`; });
  return c;
}

// ---------- time ----------

const rtf = new Intl.RelativeTimeFormat(L, { numeric: "auto" });
function rel(d, mode, tz) {
  const s = Math.max(0, (Date.now() - d) / 1000);
  const dayMonth = () => fmtIn(tz, d, { day: "numeric", month: mode === "long" ? "long" : "short" });
  if (mode === "long") {
    if (s < 3600) return rtf.format(-Math.max(1, Math.floor(s / 60)), "minute");
    if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
    if (s < 7 * 86400) return rtf.format(-Math.floor(s / 86400), "day");
    if (s < 30 * 86400) return rtf.format(-Math.floor(s / 604800), "week");
    return dayMonth();
  }
  if (s < 3600) return Math.max(1, Math.floor(s / 60)) + (FR ? " min" : "m");
  if (s < 86400) return Math.floor(s / 3600) + (FR ? " h" : "h");
  if (mode === "x") return dayMonth();
  if (s < 7 * 86400) return Math.floor(s / 86400) + (FR ? " j" : "d");
  if (s < 35 * 86400) return Math.floor(s / 604800) + (FR ? " sem." : "w");
  return dayMonth();
}
// Published: the network's relative time. Otherwise: the planned or scheduled day (the hour is above the mockup).
function stamp(c, mode) {
  const p = c.pp.post;
  if (p.status === "published" && p.published_at) return rel(new Date(p.published_at), mode, c.tz);
  const when = p.planned_at || p.scheduled_at;
  return when ? fmtIn(c.tz, new Date(when), { day: "numeric", month: "short" }) : "";
}

// ---------- X ----------

function mockX(c) {
  const root = el("div", "nw nw-x");
  const parts = c.pp.texts.length ? c.pp.texts : [{ text: "" }];
  parts.forEach((t, i) => {
    const row = el("article", "x-post" + (i < parts.length - 1 ? " cont" : ""));
    const side = el("div", "x-side");
    side.append(avatar(c, 40));
    const main = el("div", "x-main");
    const head = el("div", "x-head");
    head.append(el("b", "x-name", c.name), el("span", "x-sub", `${at(c.handle)} · ${stamp(c, "x")}`), ic(G.more, "x-more"));
    main.append(head);
    if (t.text) main.append(folded(t.text, { cls: "x-text", fold: t.limit > 280 ? 280 : 0, more: FR ? "Afficher plus" : "Show more", ell: "… " }));
    const list = partMedia(c, i);
    if (list.length) {
      const pc = { ...c, media: list, video: i === 0 ? c.video : list.some(isVid) };
      const g = grid(pc, "x-media", 4);
      if (list.length === 1) fit(g, g.querySelector("img,video") || g, 0.75, 1.91, "16 / 9");
      main.append(g);
    }
    const st = i === 0 ? c.st : {};
    const bar = el("div", "x-actions");
    bar.append(action(G.xReply, num(st.comments)), action(G.xRepost, num(st.shares)), action(G.heart, num(st.likes)),
      action(G.xViews, num(st.views)));
    const right = el("span", "x-right");
    right.append(ic(G.bookmark), ic(G.upload));
    bar.append(right);
    main.append(bar);
    row.append(side, main);
    root.append(row);
  });
  return root;
}

// ---------- Threads ----------

function mockThreads(c) {
  const root = el("div", "nw nw-th");
  const parts = c.pp.texts.length ? c.pp.texts : [{ text: "" }];
  parts.forEach((t, i) => {
    const row = el("article", "th-post" + (i < parts.length - 1 ? " cont" : ""));
    const side = el("div", "th-side");
    side.append(avatar(c, 36));
    const main = el("div", "th-main");
    const head = el("div", "th-head");
    head.append(el("b", "", bare(c.handle)), el("span", "th-time", stamp(c, "compact")), ic(G.more, "th-more"));
    main.append(head);
    if (t.text) main.append(folded(t.text, { cls: "th-text" }));
    const list = partMedia(c, i);
    if (list.length === 1) {
      const box = el("div", "th-one");
      const n = media(list[0]);
      box.append(n);
      if (isVid(list[0]) || (i === 0 && c.video)) box.append(playBadge());
      fit(box, n, 0.75, 1.91, "4 / 5");
      main.append(box);
    } else if (list.length) {
      const strip = slides(list, "th-strip", i === 0 ? c.pager : pager(list.length));
      [...strip.children].forEach((f) => fit(f, f.firstChild, 0.56, 1.91, "3 / 4"));
      main.append(strip);
    }
    const st = i === 0 ? c.st : {};
    const bar = el("div", "th-actions");
    bar.append(action(G.heart, num(st.likes)), action(G.bubble, num(st.comments)), action(G.repost, num(st.shares)), action(G.plane, ""));
    main.append(bar);
    row.append(side, main);
    root.append(row);
  });
  return root;
}

// ---------- Instagram ----------

function mockInstagram(c) {
  if (c.story) return igStory(c);
  if (c.reel) return vertical(c, "ig");
  const root = el("div", "nw nw-ig");
  const head = el("div", "ig-head");
  head.append(avatar(c, 32), el("b", "", bare(c.handle)), ic(G.more, "ig-more"));
  root.append(head);
  const n = c.media.length;
  let dd = null;
  if (n) {
    const wrap = el("div", "ig-media");
    dd = n > 1 ? dots(c.pager, "ig-dots") : null;
    const track = slides(c.media, "ig-track", c.pager);
    wrap.append(track);
    if (n > 1) wrap.append(counterOf(c.pager, "ig-count"));
    if (c.video && n === 1) wrap.append(playBadge());
    // Instagram crops every slide to the first one's shape, between 4:5 and 1.91:1.
    fit(wrap, track.querySelector("img,video") || track, 0.8, 1.91, "4 / 5");
    root.append(wrap);
  }
  const bar = el("div", "ig-actions");
  bar.append(action(G.heart, num(c.st.likes)), action(G.bubble, num(c.st.comments)), action(G.repost, ""),
    action(G.plane, num(c.st.shares)));
  if (dd) bar.append(dd);
  bar.append(action(G.bookmark, "", "ig-save"));
  root.append(bar);
  const t = c.pp.texts[0];
  if (t && t.text) {
    root.append(folded(t.text, { cls: "ig-cap", fold: t.fold, more: NT.more, ell: "… ",
      lead: () => el("b", "", bare(c.handle)) }));
  }
  if (c.st.comments > 0) root.append(el("div", "ig-all", NT.viewAll(fCompact.format(c.st.comments))));
  if (c.pp.texts.length > 1) root.append(metaComments(c, "ig"));
  root.append(el("div", "ig-time", stamp(c, "long")));
  return root;
}

function igStory(c) {
  const root = el("div", "nw vt vt-story");
  const stage = el("div", "vt-stage");
  if (c.media.length) stage.append(slides(c.media, "vt-track", c.pager, fullScreen));
  root.append(stage, el("div", "vt-shade top"));
  const bars = el("div", "st-bars");
  (c.media.length ? c.media : [0]).forEach((_, i) => bars.append(el("i", i === c.pager.i ? "on" : "")));
  c.pager.on((i) => [...bars.children].forEach((b, j) => b.classList.toggle("on", j === i)));
  const head = el("div", "st-head");
  head.append(avatar(c, 32), el("b", "", bare(c.handle)), el("span", "st-time", stamp(c, "compact")), el("span", "nw-flex"),
    ic(G.more), ic(G.close));
  const foot = el("div", "st-foot");
  foot.append(el("span", "st-input", NT.sendMsg), ic(G.heart), ic(G.plane));
  root.append(bars, head, foot);
  return root;
}

// ---------- full-screen vertical video: Reels, TikTok, Shorts, Facebook Reels ----------

function vertical(c, net) {
  const root = el("div", `nw vt vt-${net}`);
  const n = c.media.length;
  const stage = el("div", "vt-stage");
  if (n) stage.append(slides(c.media, "vt-track", c.pager, fullScreen));
  if (n === 1 && c.video && !isVid(c.media[0])) stage.append(playBadge());
  root.append(stage, el("div", "vt-shade top"), el("div", "vt-shade"));

  const top = el("div", "vt-top");
  const rail = el("div", "vt-rail");
  const info = el("div", "vt-info");
  const t = c.pp.texts[0] || { text: "" };
  const st = c.st;
  const item = (d, label, filled) => { const a = action(d, label, "vt-act", filled); rail.append(a); return a; };

  if (net === "tt") {
    const tabs = el("div", "tt-tabs");
    tabs.append(el("span", "", NT.explore), el("span", "", NT.following), el("b", "", NT.forYou));
    top.append(ic(G.live), tabs, ic(G.search));
    if (n > 1) root.append(counterOf(c.pager, "tt-count"));
    const av = el("span", "tt-av");
    const plus = el("span", "tt-plus");
    plus.append(ic(G.plus));
    av.append(avatar(c, 46), plus);
    rail.append(av);
    item(G.heart, num(st.likes) || "0", true);
    item(G.ttComment, num(st.comments) || "0", true);
    item(G.bookmark, num(st.saves) || "0", true);
    item(G.ttShare, num(st.shares) || NT.share, true);
    const disc = el("span", "tt-disc");
    disc.append(avatar(c, 24));
    rail.append(disc);
    info.append(el("b", "vt-name", bare(c.handle)));
    if (c.pp.title && c.pp.title.text) info.append(el("b", "tt-title", c.pp.title.text));
    if (t.text) info.append(folded(t.text, { cls: "vt-cap", fold: 62, more: NT.more, ell: "… " }));
    const mus = el("div", "vt-audio");
    mus.append(ic(G.music), el("span", "", `${NT.sound} - ${bare(c.handle)}`));
    info.append(mus);
  } else if (net === "yt") {
    top.append(el("span", "nw-flex"), ic(G.search), ic(G.moreV));
    item(G.thumb, num(st.likes) || NT.like, true);
    item(G.thumbDown, NT.dislike, true);
    item(G.ttComment, num(st.comments) || "0", true);
    item(G.ytShare, NT.share, true);
    item(G.remix, NT.remix);
    const ch = el("span", "yt-thumb");
    ch.append(avatar(c, 40, "sq"));
    rail.append(ch);
    const who = el("div", "vt-who");
    who.append(avatar(c, 28), el("b", "", at(c.handle)), el("span", "yt-sub", NT.subscribe));
    info.append(who);
    const title = (c.pp.title && c.pp.title.text) || t.text;
    if (title) info.append(el("div", "yt-stitle", title));
  } else { // Instagram Reels and Facebook Reels
    const brand = el("b", "vt-brand", NT.reels);
    brand.append(ic(G.chevron));
    top.append(brand, el("span", "nw-flex"), ic(G.camera));
    if (net === "fb") {
      item(G.thumb, num(st.likes) || NT.like);
      item(G.fbComment, num(st.comments) || "");
      item(G.fbShare, num(st.shares) || NT.share);
    } else {
      item(G.heart, num(st.likes));
      item(G.bubble, num(st.comments));
      item(G.repost, "");
      item(G.plane, num(st.shares));
    }
    item(G.more, "");
    const thumb = el("span", "ig-audio");
    thumb.append(avatar(c, 28, "sq"));
    rail.append(thumb);
    const who = el("div", "vt-who");
    who.append(avatar(c, 32), el("b", "", net === "fb" ? c.name : bare(c.handle)), el("span", "vt-follow", NT.follow));
    info.append(who);
    if (t.text) info.append(folded(t.text, { cls: "vt-cap", fold: 34, more: NT.more, ell: "… " }));
    const mus = el("div", "vt-audio");
    mus.append(ic(G.music), el("span", "", `${bare(c.handle)} · ${NT.audio}`));
    info.append(mus);
  }
  root.append(top, rail, info);
  if (n > 1) root.append(dots(c.pager, "vt-dots"));
  return root;
}

// ---------- Facebook Page ----------

function mockFacebook(c) {
  if (c.reel) return vertical(c, "fb");
  const root = el("div", "nw nw-fb");
  const head = el("div", "fb-head");
  const who = el("div", "fb-who");
  const sub = el("span", "fb-sub", stamp(c, "compact") + " · ");
  sub.append(ic(G.globe));
  who.append(el("b", "", c.name), sub);
  head.append(avatar(c, 40), who, ic(G.more, "fb-ic"), ic(G.close, "fb-ic"));
  root.append(head);
  const t = c.pp.texts[0];
  if (t && t.text) {
    const big = !c.media.length && Array.from(t.text).length <= 85 && !t.text.includes("\n");
    root.append(folded(t.text, { cls: "fb-text" + (big ? " big" : ""), fold: t.fold, more: NT.seeMore, ell: "… ", lines: 4 }));
  }
  if (c.media.length) {
    const g = grid(c, "fb-media", 5);
    if (c.media.length === 1) fit(g, g.querySelector("img,video") || g, 0.8, 1.91, "1 / 1");
    root.append(g);
  }
  const st = c.st;
  if (st.likes || st.comments || st.shares) {
    const counts = el("div", "fb-counts");
    const l = el("span", "fb-likes");
    if (st.likes) { const b = el("span", "fb-badge"); b.append(ic(G.thumb, "", true)); l.append(b, el("span", "", num(st.likes))); }
    const r = el("span", "", [st.comments && `${num(st.comments)} ${NT.comments}`, st.shares && `${num(st.shares)} ${NT.shares}`].filter(Boolean).join("  "));
    counts.append(l, r);
    root.append(counts);
  }
  const bar = el("div", "fb-actions");
  bar.append(action(G.thumb, NT.like), action(G.fbComment, NT.comment), action(G.fbShare, NT.share));
  root.append(bar);
  if (c.pp.texts.length > 1) root.append(metaComments(c, "fb"));
  return root;
}

// ---------- LinkedIn page ----------

function mockLinkedIn(c) {
  const root = el("div", "nw nw-li");
  const head = el("div", "li-head");
  const who = el("div", "li-who");
  who.append(el("b", "", c.name));
  if (c.pp.followers) who.append(el("span", "", `${new Intl.NumberFormat(L).format(c.pp.followers)} ${NT.followers}`));
  const when = el("span", "", stamp(c, "compact") + " • ");
  when.append(ic(G.globe));
  who.append(when);
  head.append(avatar(c, 48, "sq"), who, ic(G.more, "li-ic"));
  root.append(head);
  const [first, ...comments] = c.pp.texts;
  if (first && first.text) root.append(folded(first.text, { cls: "li-text", fold: first.fold, more: NT.more, ell: " …", lines: 3 }));
  if (c.pp.document && c.media.length) root.append(liDocument(c));
  else if (c.media.length) {
    const g = grid(c, "li-media", 4);
    if (c.media.length === 1) fit(g, g.querySelector("img,video") || g, 0.8, 1.91, "1.91 / 1");
    root.append(g);
  }
  const st = c.st;
  if (st.likes || st.comments || st.shares) {
    const counts = el("div", "li-counts");
    const l = el("span", "li-likes");
    if (st.likes) {
      const b = el("span", "li-badge");
      b.append(ic(G.thumb, "", true));
      l.append(b, el("span", "", num(st.likes)));
    }
    counts.append(l, el("span", "", [st.comments && `${num(st.comments)} ${NT.comments}`, st.shares && `${num(st.shares)} ${NT.reposts}`].filter(Boolean).join(" • ")));
    root.append(counts);
  }
  const bar = el("div", "li-actions");
  bar.append(action(G.thumb, NT.like), action(G.liComment, NT.comment), action(G.xRepost, NT.repost), action(G.plane, NT.send));
  root.append(bar);
  comments.forEach((t) => {
    const row = el("div", "li-comment");
    const bubble = el("div", "li-bubble");
    const name = el("div", "li-cname");
    name.append(el("b", "", c.name), el("span", "li-author", NT.author));
    bubble.append(name, folded(t.text, { cls: "li-ctext", fold: 0, more: NT.more }));
    const col = el("div", "li-ccol");
    col.append(bubble, el("div", "li-cact", `${NT.like} · ${NT.reply}`));
    row.append(avatar(c, 32, "sq"), col);
    root.append(row);
  });
  return root;
}

// The images sent as one PDF document: LinkedIn shows it as a swipeable carousel under its title.
function liDocument(c) {
  const box = el("div", "li-doc");
  const head = el("div", "li-doc-head");
  head.append(el("b", "", c.pp.document.title), counterOf(c.pager, "li-doc-page", " / "));
  const track = slides(c.media, "li-doc-track", c.pager);
  fit(track, track.querySelector("img") || track, 0.8, 1.91, "4 / 5");
  box.append(head, track);
  return box;
}

// ---------- TikTok ----------

function mockTikTok(c) {
  return vertical(c, "tt");
}

// ---------- YouTube ----------

function mockYouTube(c) {
  if (c.short) return vertical(c, "yt");
  const root = el("div", "nw nw-yt");
  const box = el("div", "yt-player");
  if (c.media[0]) {
    box.append(player(c.media[0]));
    if (!isVid(c.media[0])) box.append(playBadge("yt-big"));
  }
  root.append(box);
  const info = el("div", "yt-info");
  const title = (c.pp.title && c.pp.title.text) || "";
  info.append(el("div", "yt-title", title));
  const views = c.live && c.st.views !== undefined ? `${fCompact.format(c.st.views)} ${NT.views}` : "";
  const meta = el("div", "yt-meta", [views, stamp(c, "long")].filter(Boolean).join(" · ") + " ");
  meta.append(el("b", "", `…${NT.more}`));
  info.append(meta);
  const ch = el("div", "yt-channel");
  const who = el("div", "yt-who");
  who.append(el("b", "", c.name));
  if (c.pp.followers) who.append(el("span", "", fCompact.format(c.pp.followers)));
  ch.append(avatar(c, 36), who, el("span", "yt-subscribe", NT.subscribe));
  info.append(ch);
  const chips = el("div", "yt-chips");
  const like = el("span", "yt-chip yt-like");
  like.append(ic(G.thumb), el("span", "", num(c.st.likes)), el("i"), ic(G.thumbDown));
  const chip = (d, label) => { const x = el("span", "yt-chip"); x.append(ic(d), el("span", "", label)); chips.append(x); };
  chips.append(like);
  chip(G.ytShare, NT.share); chip(G.remix, NT.remix); chip(G.saveList, NT.save); chip(G.download, NT.download);
  info.append(chips);
  const t = c.pp.texts[0];
  if (t && t.text) {
    const desc = el("div", "yt-desc");
    desc.append(el("b", "", [views, stamp(c, "long")].filter(Boolean).join("  ")));
    desc.append(folded(t.text, { cls: "yt-dtext", fold: t.fold || 160, more: NT.more, ell: "…", lines: 3 }));
    info.append(desc);
  }
  root.append(info);
  return root;
}

// ---------- the post in its app ----------

const MOCKS = { x: mockX, threads: mockThreads, instagram: mockInstagram, facebook: mockFacebook,
  "linkedin-page": mockLinkedIn, tiktok: mockTikTok, youtube: mockYouTube };

// postContext is what the mockups draw from: null when Relay has no mockup for the network. short tells that a
// YouTube video is a Short (only its shape says so when the option is not set).
function postContext(pp, tz, pg, short) {
  const acc = pp.account, net = acc && acc.provider;
  if (!MOCKS[net]) return null;
  const opts = pp.post.options || {};
  const kind = String(opts.kind || "").toLowerCase();
  const mt = String(opts.media_type || "").toUpperCase();
  const vids = pp.media.filter(isVid).length;
  const live = pp.post.status === "published";
  const c = {
    pp, tz, live, net, pager: pg,
    name: acc.name || bare(acc.handle) || NET_NAMES[net],
    handle: acc.handle || acc.name || "",
    av: pp.account_avatar || acc.avatar || "",
    st: (live && pp.stats) || {},
    media: pp.media,
    video: vids > 0 || ["video", "reel", "short"].includes(kind),
    story: net === "instagram" && (mt === "STORIES" || kind === "story"),
    short: net === "youtube" && (opts.shorts === true || kind === "short" || !!short),
  };
  c.reel = net === "facebook" ? opts.reel === true || kind === "reel"
    : net === "instagram" && !c.story && (mt === "REELS" || kind === "reel" || opts.reel === true || (pp.media.length === 1 && vids === 1));
  c.full = net === "tiktok" || c.story || c.reel || c.short; // the post takes the whole screen
  return c;
}

const drawPost = (c) => MOCKS[c.net](c);

// The app's own bars around the post.
function topBar(c) {
  const bar = el("div", `ap-top ap-${c.net}`);
  const row = el("div", "ap-row");
  const logo = () => svg(ICONS[c.net], { filled: true, evenodd: true });
  if (c.net === "instagram") row.append(ic(G.plus), logo(), ic(G.heart));
  else if (c.net === "facebook") row.append(el("b", "ap-word", "facebook"), el("span", "nw-flex"), ic(G.plus), ic(G.search), ic(G.fbComment));
  else if (c.net === "x") row.append(avatar(c, 32), logo(), ic(G.spark));
  else if (c.net === "threads") row.append(logo());
  else if (c.net === "linkedin-page") {
    const find = el("span", "ap-find");
    find.append(ic(G.search), el("span", "", NT.search));
    row.append(avatar(c, 32), find, ic(G.liComment));
  }
  bar.append(row);
  if (c.net === "x") {
    const tabs = el("div", "ap-tabs");
    tabs.append(el("b", "", NT.forYouX), el("span", "", NT.following));
    bar.append(tabs);
  }
  return bar;
}

function tabBar(c) {
  const TABS = {
    tiktok: [["home", NT.home], ["people", NT.friends], "create", ["chat", NT.inbox], ["person", NT.me]],
    instagram: [["home"], ["reels"], ["plane"], ["search"], "avatar"],
    facebook: [["home", NT.home], ["watch", NT.reels], ["people", NT.friends], ["shop", NT.market], ["bell", NT.notifs], ["menu", NT.menu]],
    x: [["home"], ["search"], ["spark"], ["bell"], ["mail"]],
    threads: [["home"], ["search"], ["plus"], ["heart"], ["person"]],
    "linkedin-page": [["home", NT.home], ["watch", NT.video], ["people", NT.network], ["bell", NT.notifs], ["bag", NT.jobs]],
    youtube: [["home", NT.home], ["reels", NT.shorts], ["plus"], ["subs", NT.subs], ["person", NT.you]],
  };
  const on = c.reel || c.short ? 1 : 0;
  const bar = el("div", `ap-bar ap-${c.net}`);
  TABS[c.net].forEach((t, i) => {
    const b = el("span", i === on ? "on" : "");
    if (t === "create") b.append(el("i", "tt-create", "+"));
    else if (t === "avatar") b.append(avatar(c, 25));
    else { b.append(ic(G[t[0]], "", i === on && t[0] === "home")); if (t[1]) b.append(el("span", "", t[1])); }
    bar.append(b);
  });
  return bar;
}

// phone draws the app on a real-size device (393 × 852 points); the page scales it. Its clock shows the time the
// post goes out.
function phone(c) {
  const p = c.pp.post;
  const at = p.published_at || p.scheduled_at || p.planned_at;
  const clock = fmtIn(c.tz, at ? new Date(at) : new Date(), { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");
  const watch = c.net === "youtube" && !c.full;
  const screen = el("div", `ph-screen nw nw-${{ x: "x", threads: "th", instagram: "ig", facebook: "fb", "linkedin-page": "li", youtube: "yt" }[c.net] || c.net}${c.full ? " full" : ""}${watch ? " watch" : ""}`);
  if (!c.full && !watch) screen.append(topBar(c));
  if (c.full) screen.append(drawPost(c));
  else {
    const feed = el("div", "ph-feed");
    feed.append(drawPost(c));
    for (let i = 0; i < 2; i++) { // the rest of the feed, in grey
      const g = el("div", "nw-ghost");
      for (const x of ["av", "l1", "l2", "box"]) g.append(el("i", x));
      feed.append(g);
    }
    screen.append(feed);
  }
  if (!c.story && !watch) screen.append(tabBar(c));
  const status = el("div", "ph-status");
  const right = el("span", "ph-right");
  right.append(ic("M3 18h1.5M8.2 18v-3.2M13.4 18v-6.6M18.6 18V7.5", "sig"), ic("M4 10.4a11.6 11.6 0 0 1 16 0M7 13.8a7.2 7.2 0 0 1 10 0M10.3 17.2a2.5 2.5 0 0 1 3.4 0", "wifi"), el("i", "bat"));
  status.append(el("b", "", clock), el("i", "ph-island"), right);
  screen.append(status, el("i", "ph-home"));
  const dev = el("div", "ph");
  dev.append(screen);
  return dev;
}
