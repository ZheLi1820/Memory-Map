"use strict";

// Journal records live in IndexedDB. A transaction stores metadata and media blobs together.
const palette = {
  joy: "#d9a54e",
  calm: "#839e9b",
  nostalgia: "#b88986",
  sadness: "#8191b4",
  love: "#c28691",
  hope: "#a4ac75",
};
const state = {
  scope: "My Map",
  mode: "Map",
  view: "Map",
  camera: { lat: 20, lng: 0, zoom: 1.5 },
  filters: {},
  cutoff: "",
  selected: "",
  mute: true,
  region: null,
};
const blankJournal = () => ({
  revision: 0,
  profile: null,
  places: [],
  memories: [],
  collections: [],
  letters: {},
  palette: { ...palette },
  emblem: null,
  reminders: [],
});
let journal = blankJournal();
let database;
let journalKey = "personal";
let actor = "local";
const isSample = () => journalKey === "sample";
const ownerOf = (m) => m.ownerId || "local";
let writing = false;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : String(Date.now()) + Math.random().toString(36).slice(2);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
const ink = (value) => (/^#[0-9a-f]{6}$/i.test(value) ? value : "#b88d74");
const favoriteOf = (m) => m.favoriteBy?.includes(actor) || (!isSample() && !!m.favorite);
const unique = (values) => [...new Set(values.filter(Boolean))];
const csv = (value) => unique(value.split(",").map((x) => x.trim()));
const sortedDates = (records) => unique(records.map((m) => m.date)).sort();
const placeOf = (id) => journal.places.find((p) => p.id === id);
const placeName = (id) => placeOf(id)?.name || "Unnamed location";
function titleOf(m) {
  if (m.title) return m.title;
  const line = m.text?.split("\n")[0].trim();
  if (!line) return m.media?.[0]?.name || "Memory";
  const chars = Array.from(line);
  if (chars.length <= 64) return line;
  const preview = chars.slice(0, 63).join("");
  return (preview.replace(/\s+\S*$/, "") || preview) + "…";
}
const shortDate = (date) =>
  date
    ? new Date(date + "T12:00:00").toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";
const colorOf = (m) =>
  ink(
    m.perspectives?.find((p) => p.authorId === actor)?.color ||
      m.color ||
      m.photoColor ||
      journal.profile?.color ||
      "#b88d74",
  );
function localDate(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function openJournal() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("tc5003-memory-map", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("journal");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      database = request.result;
      const read = database.transaction("journal").objectStore("journal").get(journalKey);
      read.onsuccess = () => {
        journal = read.result || blankJournal();
        resolve();
      };
      read.onerror = () => reject(read.error);
    };
  });
}
async function commit(change) {
  if (writing) throw Error("A save is in progress. Please try again.");
  writing = true;
  try {
    const next = structuredClone(journal);
    change(next);
    const expired = new Set(
      next.memories
        .filter((m) => m.deletedAt && Date.now() - m.deletedAt >= 30 * 86400000)
        .map((m) => m.id),
    );
    next.memories = next.memories.filter((m) => !expired.has(m.id));
    if (next.invites) next.invites = next.invites.filter((i) => !expired.has(i.eventId));
    if (next.notices) next.notices = next.notices.filter((n) => !expired.has(n.eventId));
    for (const key of Object.keys(next.notes || {}))
      if (expired.has(key.split("|")[1])) delete next.notes[key];
    await new Promise((resolve, reject) => {
      const tx = database.transaction("journal", "readwrite");
      const store = tx.objectStore("journal");
      const current = store.get(journalKey);
      let conflict = false;
      current.onsuccess = () => {
        if ((current.result?.revision || 0) !== journal.revision) {
          conflict = true;
          tx.abort();
          return;
        }
        next.revision = journal.revision + 1;
        store.put(next, journalKey);
      };
      tx.oncomplete = resolve;
      tx.onabort = () =>
        reject(
          Error(
            conflict
              ? "Another tab changed this journal. Reload before editing."
              : "The save did not finish. Check browser storage and retry.",
          ),
        );
      tx.onerror = () => reject(tx.error);
    });
    journal = next;
  } finally {
    writing = false;
  }
}
function live() {
  return journal.memories.filter((m) => !m.deletedAt && (!m.unlock || m.unlock <= localDate()));
}
function scoped() {
  // Local journals have one author. Only accepted shared events may enter Our Map.
  return live().filter(
    (m) =>
      canSee(m) &&
      (ownerOf(m) === actor || m.participantIds?.includes(actor)) &&
      (state.scope === "My Map" || (m.participantIds || []).length > 1),
  );
}
// Combine filter categories with AND. Empty selections accept every value.
function matches(m, f = state.filters) {
  const p = placeOf(m.placeId) || {};
  const contains = (value, term) =>
    String(value || "")
      .toLowerCase()
      .includes(term.toLowerCase());
  return (
    (!f.keyword || contains([m.title, m.text].join(" "), f.keyword)) &&
    (!f.location || contains([p.name, p.city, p.country].join(" "), f.location)) &&
    (!f.from || m.date >= f.from) &&
    (!f.to || m.date <= f.to) &&
    (!f.member || m.participantIds?.includes(f.member)) &&
    (!f.emotion || m.emotion === f.emotion) &&
    (!f.person || m.people.some((v) => contains(v, f.person))) &&
    (!f.tag || m.tags.some((v) => contains(v, f.tag))) &&
    (!f.collection ||
      m.collections.includes(f.collection) ||
      (f.collection === "auto-milestones" && m.milestone) ||
      (f.collection === "auto-favorites" && favoriteOf(m)))
  );
}
function eligible() {
  return scoped()
    .filter((m) => matches(m) && (!state.cutoff || m.date <= state.cutoff))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}
function byPlace(records) {
  const groups = new Map();
  for (const m of records) {
    if (!groups.has(m.placeId)) groups.set(m.placeId, []);
    groups.get(m.placeId).push(m);
  }
  return groups;
}
function tally(values) {
  const counts = new Map();
  for (const v of values.filter(Boolean)) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
function leaders(entries) {
  const high = Math.max(0, ...entries.map((pair) => pair[1]));
  return entries.filter((pair) => pair[1] === high).map((pair) => pair[0]);
}
// Counts come from event IDs and occurrence dates. Extra files never add a visit.
function statistics(records) {
  const groups = byPlace(records),
    places = [...groups.keys()].map(placeOf).filter(Boolean);
  const dated = [...groups].map(([id, ms]) => [id, sortedDates(ms).length]);
  return {
    count: records.length,
    places: places.length,
    cities: unique(places.filter((p) => p.city).map((p) => p.country + "|" + p.city)).length,
    countries: unique(places.map((p) => p.country)).length,
    days: sortedDates(records).length,
    repeats: dated.filter((pair) => pair[1] > 1).length,
    most: leaders([...groups].map(([id, ms]) => [id, ms.length])),
    mostDays: leaders(dated),
    happy: leaders(tally(records.filter((m) => m.emotion === "joy").map((m) => m.placeId))),
    emotions: tally(records.map((m) => m.emotion)),
    colors: tally(records.map(m => colorOf(m).toLowerCase())),
    months: tally(records.map((m) => m.date.slice(0, 7))),
    shared: records.filter((m) => (m.participantIds || []).length > 1).length,
  };
}
const objectURLs = new WeakMap();
function blobURL(blob) {
  if (!objectURLs.has(blob)) objectURLs.set(blob, URL.createObjectURL(blob));
  return objectURLs.get(blob);
}
function icon(name) {
  return '<i aria-hidden="true" data-icon="' + esc(name) + '"></i>';
}
function icons() {
  for (const el of $$("[data-icon]")) el.setAttribute("aria-hidden", "true");
}
function input(label, name, value = "", type = "text", extra = "") {
  return (
    '<label class="field">' +
    esc(label) +
    '<input type="' +
    type +
    '" name="' +
    name +
    '" value="' +
    esc(value) +
    '" ' +
    extra +
    "></label>"
  );
}
function options(values, selected = "") {
  return values
    .map(
      (v) =>
        "<option " +
        (v === selected ? "selected" : "") +
        ' value="' +
        esc(v) +
        '">' +
        esc(v) +
        "</option>",
    )
    .join("");
}
function button(label, action, attr = "") {
  return '<button type="button" data-act="' + action + '" ' + attr + ">" + esc(label) + "</button>";
}
function mediaHTML(item) {
  const url = blobURL(item.blob),
    tag = item.type.split("/")[0];
  if (tag === "image")
    return '<img loading="lazy" src="' + url + '" alt="' + esc(item.alt || item.name) + '">';
  if (tag === "video" || tag === "audio")
    return (
      "<" +
      tag +
      ' controls preload="metadata" ' +
      (state.mute ? "muted " : "") +
      'src="' +
      url +
      '" aria-label="' +
      esc(item.name) +
      '"></' +
      tag +
      ">"
    );
  return "";
}
async function photoHue(media) {
  const item = media.find((a) => a.type.startsWith("image/"));
  if (!item) return "";
  try {
    const bitmap = await createImageBitmap(item.blob),
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, 24, 24);
    bitmap.close();
    const pixels = ctx.getImageData(0, 0, 24, 24).data,
      bins = new Map();
    for (let i = 0; i < pixels.length; i += 4) {
      const rgb = Array.from(pixels.slice(i, i + 3));
      if (pixels[i + 3] < 128 || Math.max(...rgb) - Math.min(...rgb) < 22) continue;
      const key = rgb.map((x) => Math.floor(x / 48)).join(","),
        b = bins.get(key) || [0, 0, 0, 0];
      rgb.forEach((v, c) => (b[c] += v));
      b[3]++;
      bins.set(key, b);
    }
    const b = [...bins.values()].sort((a, z) => z[3] - a[3])[0];
    return b
      ? "#" +
          b
            .slice(0, 3)
            .map((n) =>
              Math.round(n / b[3])
                .toString(16)
                .padStart(2, "0"),
            )
            .join("")
      : "";
  } catch {
    return "";
  }
}
