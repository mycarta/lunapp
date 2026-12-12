// Lunenburg Events — Phase 1 prototype frontend

const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_LONG = ["January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"];

const KNOWN_CATEGORIES = new Set([
  "music", "theater", "arts", "festival", "film", "social", "dance", "community"
]);

// Parse "YYYY-MM-DD" as a local-time Date (no timezone surprises).
function parseLocalDate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function daysBetween(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
}

function isWeekend(d) {
  const day = d.getDay();
  return day === 0 || day === 6;
}

function formatRelative(diff, date) {
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff > 1 && diff < 7) return WEEKDAY_LONG[date.getDay()];
  return null;
}

function formatDate(d) {
  return `${WEEKDAY_LONG[d.getDay()]}, ${MONTH_LONG[d.getMonth()]} ${d.getDate()}`;
}

function formatDateShort(d) {
  return `${MONTH_LONG[d.getMonth()]} ${d.getDate()}`;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "className") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, v);
    }
  }
  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    if (typeof child === "string") node.appendChild(document.createTextNode(child));
    else node.appendChild(child);
  }
  return node;
}

function categoryClass(category) {
  const c = (category || "").toLowerCase();
  return KNOWN_CATEGORIES.has(c) ? `category--${c}` : "category--community";
}

function categoryLabel(category) {
  if (!category) return "Event";
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function renderEvent(evt) {
  const header = el("div", { className: "event__header" }, [
    el("h3", { className: "event__title" }, [
      evt.url
        ? el("a", { href: evt.url, target: "_blank", rel: "noopener noreferrer", text: evt.title })
        : document.createTextNode(evt.title)
    ]),
    el("span", {
      className: `category ${categoryClass(evt.category)}`,
      text: categoryLabel(evt.category)
    })
  ]);

  const timeParts = [];
  if (evt.time) timeParts.push(evt.time);
  if (evt.end_time) timeParts.push(`– ${evt.end_time}`);
  const timeStr = timeParts.join(" ");

  const metaChildren = [];
  if (timeStr) {
    metaChildren.push(el("span", { className: "event__time", text: timeStr }));
  }
  if (evt.venue) {
    if (metaChildren.length) metaChildren.push(el("span", { className: "dot", text: "·" }));
    metaChildren.push(el("span", { className: "event__venue", text: evt.venue }));
  }
  if (evt.location && evt.location !== evt.venue) {
    metaChildren.push(el("span", { className: "dot", text: "·" }));
    metaChildren.push(el("span", { className: "event__location", text: evt.location }));
  }
  const meta = el("p", { className: "event__meta" }, metaChildren);

  const desc = evt.description
    ? el("p", { className: "event__description", text: evt.description })
    : null;

  const links = el("div", { className: "event__links" });
  if (evt.ticket_url) {
    links.appendChild(el("a", {
      className: "event__link event__link--ticket",
      href: evt.ticket_url,
      target: "_blank",
      rel: "noopener noreferrer",
      text: "Tickets"
    }));
  }
  if (evt.ics_url) {
    links.appendChild(el("a", {
      className: "event__link",
      href: evt.ics_url,
      target: "_blank",
      rel: "noopener noreferrer",
      text: "Add to calendar"
    }));
  }
  if (evt.url && !evt.ticket_url) {
    links.appendChild(el("a", {
      className: "event__link",
      href: evt.url,
      target: "_blank",
      rel: "noopener noreferrer",
      text: evt.url_label || "Details"
    }));
  }

  const footer = el("div", { className: "event__footer" }, [
    evt.price ? el("span", { className: "event__price", text: evt.price }) : el("span"),
    links
  ]);

  return el("article", { className: "event", "data-source": evt.source || "" },
    [header, meta, desc, footer].filter(Boolean));
}

function renderDayGroup(dateKey, events, today) {
  const date = parseLocalDate(dateKey);
  const diff = daysBetween(today, date);
  const relative = formatRelative(diff, date);

  const headingChildren = [];
  if (relative) {
    headingChildren.push(el("span", { className: "when-relative", text: relative }));
    headingChildren.push(el("span", { className: "when-date", text: formatDateShort(date) }));
  } else {
    headingChildren.push(el("span", { className: "when-relative", text: formatDate(date) }));
  }
  if (isWeekend(date) && diff >= 0 && diff <= 7 && diff > 1) {
    headingChildren.push(el("span", { className: "weekend-tag", text: "Weekend" }));
  }

  const heading = el("h2", { className: "day-group__heading" }, headingChildren);
  const groupClass = "day-group" + (diff === 0 ? " day-group--today" : "");
  const group = el("section", { className: groupClass });
  group.appendChild(heading);
  for (const evt of events) group.appendChild(renderEvent(evt));
  return group;
}

function groupByDate(events) {
  const groups = new Map();
  for (const e of events) {
    if (!groups.has(e.date)) groups.set(e.date, []);
    groups.get(e.date).push(e);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  }
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function renderEmpty(container) {
  container.appendChild(el("div", { className: "empty" }, [
    el("h2", { className: "empty__title", text: "No upcoming events" }),
    el("p", { text: "Check back soon — new events are added regularly." })
  ]));
}

function renderLastUpdated(iso) {
  if (!iso) return;
  const updated = new Date(iso);
  if (isNaN(updated)) return;
  const fmt = updated.toLocaleString(undefined, {
    weekday: "short", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit"
  });
  document.getElementById("last-updated").textContent = `Last updated ${fmt}`;
}

// Data more than this many hours old is treated as "showing saved events".
// Scraper runs twice daily (12h cadence); 24h is a generous safety margin
// before we tell the user the data isn't fresh.
const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;

// Phones (iOS home-screen apps especially) often resume the app from the
// background without reloading the page, so a list loaded in the morning
// would still be showing in the afternoon. We re-check whenever the app
// comes back on screen (and periodically while it stays open), and only
// re-render when the data or the day has actually changed, so the list
// doesn't jump under someone who is reading it.
const REFRESH_AFTER_MS = 15 * 60 * 1000;
let lastCheckedAt = 0;
let shownKey = null;
let swRegistration = null;

async function loadEvents() {
  const container = document.getElementById("events");
  const status = document.getElementById("status");
  const isRefresh = shownKey !== null;

  // The service worker's networkFirst handler serves the latest events.json
  // when online and falls back to the cached copy when not. If both fail
  // (truly offline + nothing cached yet), fetch rejects and we drop into the
  // graceful "no events offline yet" message instead of a technical error.
  let data = null;
  try {
    const resp = await fetch("events.json", { cache: "no-cache" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    data = await resp.json();
  } catch (err) {
    console.warn("events.json fetch failed (no cache fallback either):", err);
  }

  lastCheckedAt = Date.now();

  if (!data) {
    // On a background refresh, keep showing what's already on screen.
    if (isRefresh || !status) return;
    status.textContent = "No events available offline yet. Connect to the internet and try again.";
    status.style.color = "var(--ink-soft)";
    status.style.fontStyle = "normal";
    return;
  }

  // If the data's last_updated is older than the scrape cadence, it's almost
  // certainly the cached copy (we're offline or the scraper is stuck). Show
  // it normally but with a subtle "showing saved events" note up top.
  const lastUpdatedDate = data.last_updated ? new Date(data.last_updated) : null;
  const isStale = !!lastUpdatedDate
    && !isNaN(lastUpdatedDate)
    && (Date.now() - lastUpdatedDate.getTime()) > STALE_THRESHOLD_MS;

  const today = startOfDay(new Date());
  const key = `${data.last_updated}|${today.getTime()}`;
  if (key === shownKey) return;
  shownKey = key;

  const upcoming = (data.events || [])
    .filter(e => e.date && parseLocalDate(e.date) >= today);

  if (status) status.remove();
  container.replaceChildren();

  // App-wide notices (from manual_seeds.json via the scraper). Also
  // re-check show_until here so a notice disappears on time even if the
  // phone is showing an older saved copy of events.json.
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  for (const n of data.notices || []) {
    if (!n || !n.text) continue;
    if (n.show_until && todayKey > n.show_until) continue;
    if (n.show_from && todayKey < n.show_from) continue;
    container.appendChild(el("div", { className: "notice", role: "note" }, [
      el("strong", { className: "notice__label", text: "NOTICE" }),
      el("span", { className: "notice__text", text: n.text })
    ]));
  }

  if (isStale) {
    const when = lastUpdatedDate.toLocaleDateString(undefined, {
      month: "short", day: "numeric"
    });
    container.appendChild(el("p", {
      className: "stale-note",
      text: `Showing saved events · Last updated ${when}`
    }));
  }

  if (upcoming.length === 0) {
    renderEmpty(container);
  } else {
    for (const [dateKey, events] of groupByDate(upcoming)) {
      container.appendChild(renderDayGroup(dateKey, events, today));
    }
  }
  renderLastUpdated(data.last_updated);
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  // Reload exactly once when a new service worker takes control of this page.
  // This handles the "stale tab open during deploy" case: the new SW activates
  // via skipWaiting()/clients.claim(), and the existing tab refreshes itself
  // against the new shell instead of stranding the user on old assets.
  //
  // Two guards against reload loops:
  //   - `reloaded` ensures we only reload once per page session.
  //   - `hadControllerAtLoad` skips the controllerchange event that fires on
  //     the very first page load (when there's no existing SW to replace).
  const hadControllerAtLoad = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloaded || !hadControllerAtLoad) return;
    reloaded = true;
    window.location.reload();
  });

  window.addEventListener("load", async () => {
    try {
      const reg = await navigator.serviceWorker.register("sw.js");
      swRegistration = reg;
      // Force an update check on every page load. The browser's default
      // SW update heuristic is sluggish on iOS Safari (sometimes deferred
      // a full session), which leaves home-screen PWAs on a stale shell.
      // Explicit .update() makes the check happen now; failures are
      // harmless (offline, etc.) so we swallow them.
      reg.update().catch(() => {});
    } catch (err) {
      console.warn("SW registration failed:", err);
    }
  });
}

function refreshIfDue() {
  if (document.visibilityState !== "visible") return;
  if (Date.now() - lastCheckedAt < REFRESH_AFTER_MS) return;
  lastCheckedAt = Date.now(); // block overlapping triggers while this runs
  loadEvents();
  // Also pick up a new app version (new SW -> controllerchange -> reload).
  if (swRegistration) {
    swRegistration.update().catch(() => {});
  }
}

document.addEventListener("visibilitychange", refreshIfDue);
window.addEventListener("pageshow", (e) => { if (e.persisted) refreshIfDue(); });
setInterval(refreshIfDue, 5 * 60 * 1000);

loadEvents();
