"use strict";

const navigation = [
  ["Map", "map"],
  ["Calendar", "calendar"],
  ["Timeline", "timeline"],
  ["Emotions", "emotion"],
  ["People", "people"],
  ["Collections", "collection"],
];
const prompts = [
  "Where is a place that feels like home?",
  "Where did you meet someone important to you?",
  "Where is a place you wish you could return to?",
];
const actions = {};
let draft = null,
  selectingLocation = false,
  dockOrigin = null,
  toastTimer,
  replayTimer,
  previewTimer,
  previewPlayer,
  recorder,
  recordStream;
let selectedDay = localDate(),
  month = selectedDay.slice(0, 7),
  currentMemory = "",
  audioPermission = false;
const user = () => (isSample() ? journal.users.find((u) => u.id === actor) : journal.profile);
function toast(message, label, fn) {
  const box = $("#toast");
  clearTimeout(toastTimer);
  box.replaceChildren(document.createTextNode(message));
  box.hidden = false;
  if (label) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      box.hidden = true;
      fn();
    };
    box.append(b);
  }
  toastTimer = setTimeout(() => (box.hidden = true), label ? 6000 : 4200);
}
function modal(html, setup) {
  const d = $("#dialog");
  d.classList.toggle("journal-surface", state.view !== "Year in review");
  $("#dialog-content").innerHTML = html;
  icons();
  if (!d.open) d.showModal();
  setup?.();
}
function closeModal() {
  $("#dialog").close();
}
function heading(name, extra = "") {
  return (
    '<div class="heading"><h2>' +
    esc(name) +
    '</h2><div class="row">' +
    extra +
    '<button type="button" data-act="close-dock" aria-label="Close panel" title="Close panel">' + icon("close") + "</button>" +
    "</div></div>"
  );
}
function showDock(html) {
  if ($("#dock").hidden) dockOrigin = document.activeElement;
  $("#dock").hidden = false;
  $("#dock").innerHTML = html;
  $("#dock").scrollTop = 0;
  icons();
  $("#dock").querySelector("button,input,select")?.focus({ preventScroll: true });
}
function abandonDraft() {
  if ($("#editor")?.dataset.saving) {
    toast("Finishing the save…");
    return false;
  }
  if (draft && !confirm("Discard this unsaved memory draft?")) return false;
  if (recorder?.state === "recording") {
    recorder.onstop = null;
    recorder.stop();
  }
  recordStream?.getTracks().forEach((t) => t.stop());
  recordStream = null;
  draft = null;
  selectingLocation = false;
  return true;
}
function closeDock(force = false) {
  if (!force && !abandonDraft()) return false;
  $("#dock").hidden = true;
  $("#dock").classList.remove("focused");
  $("#dock").replaceChildren();
  state.selected = "";
  currentMemory = "";
  stopPreview();
  dockOrigin?.focus?.({ preventScroll: true });
  queueMap();
  return true;
}
actions["close-dock"] = () => {
  if (closeDock()) refresh();
};
function setPage(name) {
  if (!closeDock()) return;
  state.view = name;
  setSearchExpanded(false);
  stopAllMedia();
  $("#results").hidden = true;
  haltReplay();
  stopPreview();
  refresh();
  if (innerWidth < 761) setNavigationExpanded(false);
  (name === "Map" ? $("#map") : $("#page")).focus({ preventScroll:true });
}
function segment(target, values, active, fn) {
  const root = $(target);
  const focusedLabel = root.contains(document.activeElement) ? document.activeElement.textContent : "";
  root.replaceChildren();
  for (const v of values) {
    const b = document.createElement("button");
    b.textContent = v;
    b.setAttribute("aria-pressed", String(v === active));
    b.onclick = () => fn(v);
    root.append(b);
    if (focusedLabel === v) b.focus({ preventScroll:true });
  }
}
function clearContext() {
  state.filters = {};
  state.cutoff = "";
  $("#query").value = "";
  state.scope = "My Map";
}
function refresh(newPlace = "") {
  if (state.view !== "Year in review") stopReport();
  if ($("#app").hidden) return;
  document.body.classList.toggle("night", state.mode === "Star Chart");
  segment("#scopes", ["My Map", "Our Map"], state.scope, (v) => {
    if (state.scope === v) return;
    const selected = state.selected,
      detail = currentMemory;
    state.scope = v;
    stopPreview();
    refresh();
    if (!draft) {
      if (detail && eligible().some((m) => m.id === detail)) showDetail(detail);
      else if (selected && eligible().some((m) => m.placeId === selected)) showPlace(selected);
      else closeDock(true);
    }
  });
  segment("#modes", ["Map", "Star Chart"], state.mode, (v) => {
    if (state.mode === v) return;
    state.mode = v;
    document.body.classList.toggle("night", v === "Star Chart");
    transitionMap();
    refresh();
  });
  $("#navigation").innerHTML = navigation
    .map(
      ([n, i]) =>
        '<button aria-label="' +
        n +
        '" title="' + n + '" data-view="' +
        n +
        '" ' +
        (state.view === n ? 'aria-current="page"' : "") +
        ">" +
        icon(i) +
        "<span>" +
        n +
        "</span></button>",
    )
    .join("");
  const browsing = navigation.some(([name]) => name === state.view);
  $("#app").classList.toggle("reading", state.view !== "Map");
  $("#toolbar").hidden = !browsing;
  $("#map-wrap").inert = state.view !== "Map";
  $("#page").hidden = state.view === "Map";
  $("#time").hidden = state.view !== "Map";
  $("#chips").innerHTML = Object.entries(state.filters)
    .filter(([, v]) => v)
    .map(([k, v]) =>
      button(
        (k === "collection" ? collectionName(v) : v) + " ×",
        "remove-filter",
        'data-key="' + esc(k) + '"',
      ),
    )
    .join("");
  $("#chips").hidden = !browsing || !$("#chips").innerHTML;
  if (!$("#chips").hidden)
    $("#chips").insertAdjacentHTML("beforeend", button("Clear all", "clear"));
  const dates = timelineDates(),
    index = state.cutoff ? dates.indexOf(state.cutoff) : dates.length - 1;
  $("#scrub").max = dates.length - 1;
  $("#scrub").disabled = dates.length < 2;
  $("#scrub").value = index < 0 ? dates.filter((v) => v <= state.cutoff).length - 1 : index;
  $("#when").textContent = shortDate(state.cutoff || localDate());
  $("#play").disabled = dates.length < 2;
  $("#mute").innerHTML = icon(state.mute ? "mute" : "sound");
  $("#mute").setAttribute("aria-label", state.mute ? "Enable sound previews" : "Mute sound");
  let journalLink = "";
  if (journalKey === "classroom") journalLink = button("Open my own map", "personal");
  if (isSample()) journalLink = button("Sample journal · " + user().displayName, "members");
  $("#journal-switch").innerHTML = journalLink;
  let caption = "";
  if (selectingLocation) caption += "<p>Select a point on the map or search Places.</p>";
  else if (state.scope === "Our Map" && !scoped().length)
    caption += isSample()
      ? "<p>No accepted shared memories yet.</p>"
      : button("Explore Our Map in the sample journal", "sample");
  else if (!eligible().length && Object.values(state.filters).some(Boolean))
    caption += button("No matches · Clear filters", "clear");
  if (state.mode === "Star Chart" && state.view === "Map") caption += chartCategories();
  $("#map-caption").innerHTML = caption;
  if (state.view !== "Map") renderPage();
  drawMap(newPlace);
  icons();
}
actions["remove-filter"] = (b) => {
  delete state.filters[b.dataset.key];
  refresh();
};
actions.clear = () => {
  state.filters = {};
  $("#query").value = "";
  refresh();
};
function timelineDates() {
  const dates = sortedDates(scoped().filter((m) => matches(m)));
  if (!dates.length) return [localDate()];
  const start = new Date(dates[0] + "T12:00:00");
  start.setDate(start.getDate() - 1);
  return unique([localDate(start), ...dates, localDate()]).sort();
}
function haltReplay() {
  clearInterval(replayTimer);
  replayTimer = null;
  $("#play").innerHTML = icon("play");
  $("#play").setAttribute("aria-label", "Play timeline");
}
function scrubTo(date) {
  state.cutoff = date;
  stopPreview();
  if (!draft) closeDock(true);
  refresh();
  previewSound(null, date);
}
function playTimeline() {
  if (replayTimer) {
    haltReplay();
    return;
  }
  const dates = timelineDates();
  if (reduced()) {
    const next = state.cutoff ? dates.indexOf(state.cutoff) + 1 : 0;
    scrubTo(dates[next % dates.length]);
    return;
  }
  let i = state.cutoff ? dates.indexOf(state.cutoff) : 0;
  if (i < 0 || i === dates.length - 1) i = 0;
  scrubTo(dates[i]);
  $("#play").innerHTML = icon("pause");
  $("#play").setAttribute("aria-label", "Pause timeline");
  replayTimer = setInterval(
    () => {
      if (++i >= dates.length) {
        haltReplay();
        return;
      }
      scrubTo(dates[i]);
    },
    Math.min(1300, Math.max(320, 11000 / dates.length)),
  );
}
function startJournal(entryPlace = null) {
  $("#opening").hidden = true;
  $("#app").hidden = false;
  setNavigationExpanded(false);
  setTimelineExpanded(innerWidth > 760);
  setSearchExpanded(false);
  const u = user();
  if (!state.region || isSample()) {
    const p = entryPlace || u.regionPoint || findPlaces(u.currentRegion || "")[0];
    if (p) focusPlace(p, p.countryOnly ? 4 : 13);
    state.region = p;
  }
  refresh();
  announceDates();
}
function profileForm(first = false) {
  const u = user() || {};
  modal(
    "<h2>" +
      (first ? "Begin your map" : "Edit profile") +
      '</h2><form id="profile-form">' +
      input("Name or nickname *", "displayName", u.displayName, "text", "required maxlength=80") +
      input(
        "Current location · city or region *",
        "currentRegion",
        u.currentRegion,
        "text",
        'required list="region-list" autocomplete="off"',
      ) +
      '<datalist id="region-list"></datalist><small>Choose a bundled place to center your map there.</small><details><summary>More about you</summary>' +
      input("Avatar", "avatar", "", "file", 'accept="image/*"') +
      input("Hometown", "hometown", u.hometown) +
      input("Arrival date", "arrivalDate", u.arrivalDate, "date") +
      input("Reason for moving", "moveReason", u.moveReason) +
      input("First impression", "firstImpression", u.firstImpression) +
      input("Initial emotion", "initialEmotion", u.initialEmotion) +
      input("Current emotion", "currentEmotion", u.currentEmotion) +
      '<label class="row"><input type="checkbox" name="useProfileColor" ' +
      (u.color ? "checked" : "") +
      "> Use a personal color</label>" +
      input("Personal color", "color", u.color || "#b88d74", "color") +
      '</details><div class="actions"><button class="primary">Save profile</button>' +
      button("Back", "dismiss") +
      "</div></form>" +
      (first ? button("Explore the sample journal", "sample") : ""),
    () => {
      const f = $("#profile-form");
      let locations = [];
      f.currentRegion.oninput = () => {
        locations = findPlaces(f.currentRegion.value);
        $("#region-list").innerHTML = locations
          .map(
            (p) =>
              '<option value="' +
              esc([p.name, p.region, p.country].filter(Boolean).join(", ")) +
              '">',
          )
          .join("");
      };
      f.onsubmit = async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(f));
        if (!data.displayName.trim() || !data.currentRegion.trim()) {
          toast("Enter a name and current location.");
          return;
        }
        if (!f.useProfileColor.checked) data.color = "";
        delete data.useProfileColor;
        data.avatar = f.avatar.files[0] || u.avatar || null;
        data.regionPoint =
          locations.find(
            (p) => [p.name, p.region, p.country].filter(Boolean).join(", ") === data.currentRegion,
          ) ||
          findPlaces(data.currentRegion)[0] ||
          null;
        try {
          await commit((j) => {
            if (isSample())
              Object.assign(
                j.users.find((person) => person.id === actor),
                data,
              );
            else j.profile = data;
          });
          closeModal();
          state.region = null;
          startJournal();
          if (first) inspiration(true);
          else toast("Profile saved.");
        } catch (err) {
          toast(err.message);
        }
      };
    },
  );
}
actions.dismiss = closeModal;
function inspiration(first = false) {
  const pick = prompts[Math.floor(Math.random() * prompts.length)];
  modal(
    "<h2>Memory inspiration</h2><p>" +
      esc(pick) +
      '</p><div class="actions">' +
      button("Choose a place", "prompt-place", 'class="primary"') +
      button(first ? "Skip for now" : "Close", "dismiss") +
      "</div>",
  );
}
actions["prompt-place"] = () => {
  closeModal();
  openEditor();
};
function filterForm() {
  const f = state.filters;
  modal(
    '<h2>Filter memories</h2><form id="filters">' +
      input("Title or text", "keyword", f.keyword) +
      input("Place, city or country", "location", f.location) +
      input("From", "from", f.from, "date") +
      input("Through", "to", f.to, "date") +
      input("Person", "person", f.person) +
      '<label class="field">Emotion<select name="emotion"><option value="">Any emotion</option>' +
      options(Object.keys(journal.palette), f.emotion) +
      "</select></label>" +
      input("Tag or category", "tag", f.tag) +
      '<label class="field">Collection<select name="collection"><option value="">Any collection</option>' +
      allCollections()
        .map(
          (c) =>
            '<option value="' +
            esc(c.id) +
            '" ' +
            (f.collection === c.id ? "selected" : "") +
            ">" +
            esc(c.title) +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      memberFilterHTML() +
      '<div class="actions"><button class="primary">Apply filters</button>' +
      button("Clear all", "clear-dialog") +
      button("Cancel", "dismiss") +
      "</div></form>",
    () => {
      $("#filters").onsubmit = (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        if (data.from && data.to && data.from > data.to) {
          toast("Choose an end date on or after the start date.");
          return;
        }
        state.filters = data;
        closeModal();
        if (!draft) closeDock(true);
        refresh();
      };
    },
  );
}
actions.filters = filterForm;
actions["clear-dialog"] = () => {
  closeModal();
  actions.clear();
};
let searchTimer;
let placeRequest;

function cancelPlaceSearch() {
  clearTimeout(searchTimer);
  placeRequest?.abort();
  placeRequest = null;
}

function resultButton(place, index) {
  const detail = unique([place.region, place.country]).join(", ");
  return '<button data-result="' + index + '">' + esc(place.name || "Custom coordinate") +
    " <small>" + esc(detail) + "</small></button>";
}

async function addPhotonResults(q, locations, section, request) {
  const params = new URLSearchParams({ q, limit: "8" });
  // Prefer the visible city. A qualified query such as "Musée d’Orsay, Paris" searches globally.
  if (state.camera.zoom >= 7 && !q.includes(",")) {
    params.set("lat", state.camera.lat.toFixed(2));
    params.set("lon", state.camera.lng.toFixed(2));
    params.set("zoom", "12");
  }
  const timeout = setTimeout(() => request.abort(), 6000);
  try {
    const response = await fetch("https://photon.komoot.io/api/?" + params, {
      signal: request.signal, credentials: "omit", referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw new Error("Place search unavailable");
    const data = await response.json();
    if (placeRequest !== request || !section.isConnected || $("#results").hidden) return;
    const buttons = [];
    for (const feature of data.features) {
      const p = feature.properties;
      const [lng, lat] = feature.geometry?.coordinates || [];
      if (!p?.name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const borough = containing(localParts, lng, lat);
      const id = "osm-" + p.osm_type + "-" + p.osm_id;
      if (locations.some(item => item.id === id || (item.name.toLowerCase() === p.name.toLowerCase() &&
          Math.abs(item.lat - lat) < 0.001 && Math.abs(item.lng - lng) < 0.001))) continue;
      const city = borough ? "New York" : p.city || (p.type === "city" ? p.name : "");
      const place = { id, name: p.name, lat, lng, city, country: borough ? "United States of America" : p.country || "",
        countryOnly: p.type === "country",
        region: unique([[p.housenumber, p.street].filter(Boolean).join(" "), borough?.name || p.district, city, p.state]).join(", ") };
      buttons.push(resultButton(place, locations.length));
      locations.push(place);
    }
    section.innerHTML = (buttons.length ? '<div class="meta">Online places</div>' + buttons.join("") :
      '<div class="meta">No additional online matches.</div>') +
      '<small>Photon · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></small>';
  } catch {
    if (placeRequest === request) section.textContent = "Online search unavailable. Try the offline atlas or pick a map point.";
  } finally {
    clearTimeout(timeout);
  }
}

function search(delay = 0) {
  cancelPlaceSearch();
  const q = $("#query").value.trim(),
    box = $("#results");
  box.hidden = false;
  if ($("#search-type").value === "My Memories") {
    if (draft) {
      box.hidden = true;
      toast("Save or close the draft to browse memory results.");
      return;
    }
    state.filters.keyword = q;
    setPage("Timeline");
    return;
  }
  const locations = findPlaces(q);
  const online = q.length >= 3 && navigator.onLine && /\p{L}/u.test(q);
  box.innerHTML =
    (online ? '<div id="online-places" aria-live="polite"><span class="meta">Searching places via Photon…</span></div>' : "") +
    '<div class="meta">Offline atlas · countries, cities, Manhattan streets and saved places</div>' +
    locations.map(resultButton).join("") +
    (locations.length
      ? ""
      : "<p>No offline match. Enter coordinates or select a map point.</p>") +
    button("Close", "close-search");
  if (online) {
    const request = new AbortController();
    const section = $("#online-places");
    placeRequest = request;
    searchTimer = setTimeout(() => addPhotonResults(q, locations, section, request), delay);
  }
  box.onclick = (e) => {
    const b = e.target.closest("[data-result]");
    if (!b) return;
    const p = locations[+b.dataset.result];
    box.hidden = true;
    setSearchExpanded(false);
    focusPlace(p);
    if (draft) {
      setDraftPoint(p);
      return;
    }
    state.view = "Map";
    refresh();
    if (placeOf(p.id) && eligible().some((m) => m.placeId === p.id)) showPlace(p.id);
    else openEditor(p);
  };
}
actions["close-search"] = () => {
  cancelPlaceSearch();
  $("#results").hidden = true;
};
function showPlace(id) {
  if (draft && !abandonDraft()) return;
  const ms = eligible().filter((m) => m.placeId === id),
    p = placeOf(id);
  if (!p || !ms.length) return;
  state.selected = id;
  currentMemory = "";
  $("#dock").classList.remove("focused");
  showDock(
    heading(p.name) +
      '<p class="meta">' +
      esc([p.city, p.country].filter(Boolean).join(" · ")) +
      "</p><p>" +
      ms.length +
      " memories · " +
      sortedDates(ms).length +
      " distinct days</p>" +
      button("Add memory here", "add-here", 'class="primary"') +
      '<div class="stack">' +
      ms.slice().reverse().map(card).join("") +
      "</div>",
  );
  drawMap();
}
actions["add-here"] = () => openEditor(placeOf(state.selected));
function card(m) {
  return (
    '<article class="card" style="--color:' +
    colorOf(m) +
    '"><time>' +
    esc(shortDate(m.date)) +
    '</time><h3 title="' + esc(titleOf(m)) + '">' +
    esc(titleOf(m)) +
    '</h3><span class="meta">' +
    esc(placeName(m.placeId)) +
    (m.emotion ? " · " + esc(m.emotion) : "") +
    (m.milestone ? " · Milestone" : "") +
    "</span>" +
    (m.media[0] ? mediaHTML(m.media[0]) : "") +
    (m.text && m.title ? "<p>" + esc(m.text.slice(0, 140)) + "</p>" : "") +
    '<div class="actions">' +
    button("Open memory", "detail", 'data-id="' + esc(m.id) + '"') +
    button("Show on map", "locate", 'data-id="' + esc(m.id) + '"') +
    "</div></article>"
  );
}
function showDetail(id) {
  if (draft && !abandonDraft()) return;
  const m = live().find((m) => m.id === id && canSee(m));
  if (!m) return;
  currentMemory = id;
  state.selected = m.placeId;
  const own = ownerOf(m) === actor;
  showDock(
    heading(titleOf(m)) +
      '<p class="meta">' +
      esc(shortDate(m.date)) +
      " · " +
      esc(placeName(m.placeId)) +
      '</p><p><span class="swatch" style="--color:' +
      colorOf(m) +
      '"></span>' +
      esc(m.emotion || "Memory color") +
      " · " +
      esc(m.privacy || "Only Me") +
      '</p><p class="memory-text">' +
      esc(m.text) +
      "</p>" +
      m.media.map((a) => mediaHTML(a)).join("") +
      '<p class="meta">' +
      esc([...m.people, ...m.tags].join(" · ")) +
      "</p>" +
      sharedDetailHTML(m) +
      '<div class="actions">' +
      button(favoriteOf(m) ? "Remove favorite" : "Favorite", "favorite") +
      (own ? button("Edit", "edit") + button("Delete", "trash") : "") +
      button("Back to place", "back-place") +
      "</div>",
  );
  drawMap();
}
actions.detail = (b) => {
  stopAllMedia();
  showDetail(b.dataset.id);
  if (audioPermission && !state.mute)
    $("#dock audio, #dock video")
      ?.play()
      .catch(() => {});
};
actions["back-place"] = () => showPlace(state.selected);
actions.locate = (b) => {
  const m = eligible().find((m) => m.id === b.dataset.id);
  if (!m) return;
  setPage("Map");
  focusPlace(placeOf(m.placeId));
  refresh();
  showPlace(m.placeId);
};
actions.favorite = async () => {
  await commit((j) => {
    const m = j.memories.find((m) => m.id === currentMemory);
    const was = favoriteOf(m);
    m.favoriteBy = (m.favoriteBy || []).filter((id) => id !== actor);
    if (!was) m.favoriteBy.push(actor);
    delete m.favorite;
  });
  refresh();
  showDetail(currentMemory);
};
actions.edit = () => {
  const m = live().find((m) => m.id === currentMemory && ownerOf(m) === actor);
  if (m) openEditor(placeOf(m.placeId), m);
};
actions.trash = async () => {
  const id = currentMemory;
  if (!confirm("Move this memory to Recently Deleted for 30 days?")) return;
  await commit((j) => {
    const m = j.memories.find((m) => m.id === id && ownerOf(m) === actor);
    if (m) m.deletedAt = Date.now();
  });
  closeDock(true);
  refresh();
  toast("Moved to Recently Deleted.", "Undo", () => restore(id));
};
async function restore(id) {
  await commit((j) => {
    const m = j.memories.find(
      (m) => m.id === id && ownerOf(m) === actor && Date.now() - m.deletedAt < 30 * 86400000,
    );
    if (m) delete m.deletedAt;
  });
  refresh();
  toast("Memory restored.");
}
// The draft owns the selected coordinate and attachments until the transaction succeeds.
function openEditor(point = null, m = null) {
  if (draft && !abandonDraft()) return;
  state.view = "Map";
  currentMemory = "";
  state.selected = point?.id || "";
  draft = { id: m?.id || "", point, media: m ? [...m.media] : [], original: m };
  selectingLocation = !point;
  refresh();
  showDock(
    heading(
      m ? "Edit memory" : "New memory",
       '<button type="button" data-act="expand" aria-label="Expand editor" title="Expand editor" aria-pressed="false">' + icon("expand") + "</button>",
    ) +
      '<form id="editor">' +
      input(
        "Location *",
        "location",
        point?.name || "",
        "text",
        'required maxlength="160" placeholder="Search or pick a map point"',
      ) +
      '<div id="coords" class="meta"></div><div class="actions">' +
      button("Find place", "find-place") +
      button("Pick on map", "pick") +
      "</div>" +
      input(
        "Occurrence date *",
        "date",
        m?.date || localDate(),
        "date",
        'required max="' + localDate() + '"',
      ) +
      input("Memory title", "title", m?.title || "") +
      '<label class="field">Memory detail *<textarea name="text" rows="4" placeholder="A sentence, a photo, a video or a sound">' +
      esc(m?.text || "") +
      '</textarea></label><div class="preview stack" id="media-list"></div><label class="media-picker"><input type="file" name="files" multiple accept="image/*,audio/*,video/*"><span>' + icon("photo") + ' Add media</span><small>Photos, video, audio or music</small></label>' +
      button("Record voice", "record") +
      '<div id="record-info" role="status"></div><label class="field">Emotion<select name="emotion"><option value="">Choose an emotion</option>' +
      options(Object.keys(journal.palette), m?.emotion) +
      '</select></label><details><summary>More options</summary><label><input type="checkbox" name="useColor" ' +
      (m?.customColor ? "checked" : "") +
      "> Use a custom color</label>" +
      input("Memory color", "custom", m?.customColor || "#b88d74", "color") +
      input("People · separate names with commas", "people", m?.people.join(", ")) +
      input("Tags and categories · separate with commas", "tags", m?.tags.join(", ")) +
      '<label><input type="checkbox" name="milestone" ' +
      (m?.milestone ? "checked" : "") +
      "> Milestone</label><fieldset><legend>Collections</legend>" +
      editableCollections()
        .map(
          (c) =>
            '<label><input type="checkbox" name="collection" value="' +
            esc(c.id) +
            '" ' +
            (m?.collections.includes(c.id) ? "checked" : "") +
            ">" +
            esc(c.title) +
            "</label>",
        )
        .join("") +
      "</fieldset>" +
      input("Time capsule · unlock on", "unlock", m?.unlock, "date") +
      sharingFields(m) +
      '</details><p class="err" id="editor-error" role="alert"></p><div class="actions editor-actions"><button type="submit" class="primary">Save memory</button>' +
      button("Cancel", "close-dock") +
      "</div></form>",
  );
  setEditorExpanded(false);
  const f = $("#editor");
  f.onsubmit = saveEditor;
  f.files.onchange = () => {
    for (const file of f.files.files)
      if (/^(image|audio|video)\//.test(file.type))
        draft.media.push({ id: uid(), name: file.name, type: file.type, blob: file });
      else toast("Choose a supported image, audio or video file.");
    f.files.value = "";
    previewFiles();
  };
  f.location.oninput = () => {
    if (
      draft.point &&
      !draft.point.id.startsWith("point-") &&
      draft.point.name !== f.location.value
    ) {
      draft.point = null;
      selectingLocation = true;
      showCoords();
    }
  };
  previewFiles();
  showCoords();
}
function showCoords() {
  const p = draft?.point;
  $("#coords").textContent = p
    ? p.lat.toFixed(5) + ", " + p.lng.toFixed(5)
    : "Select a geographic location.";
}
function setDraftPoint(p) {
  if (!draft) return;
  draft.point = p;
  selectingLocation = false;
  $("#editor").location.value = p.name || "";
  showCoords();
  state.selected = p.id;
  refresh();
  $("#editor").location.focus();
}
function previewFiles() {
  $("#media-list").innerHTML = draft.media
    .map(
      (a, i) =>
        "<div>" +
        mediaHTML(a) +
        "<small>" +
        esc(a.name) +
        "</small> " +
        button("Remove", "remove-media", 'data-i="' + i + '"') +
        "</div>",
    )
    .join("");
}
actions["remove-media"] = (b) => {
  draft.media.splice(+b.dataset.i, 1);
  previewFiles();
};
function setEditorExpanded(open) {
  $("#dock").classList.toggle("focused", open);
  const toggle = $('#editor') && $('#dock [data-act="expand"]');
  if (!toggle) return;
  toggle.title = open ? "Return to floating panel" : "Expand editor";
  toggle.setAttribute("aria-label", toggle.title);
  toggle.setAttribute("aria-pressed", String(open));
  toggle.innerHTML = icon(open ? "collapse" : "expand");
}
actions.expand = () => setEditorExpanded(!$("#dock").classList.contains("focused"));
actions.pick = () => {
  selectingLocation = true;
  setEditorExpanded(false);
  refresh();
  $("#map").focus();
};
actions["find-place"] = () => {
  setSearchExpanded(true);
  $("#query").value = $("#editor").location.value;
  $("#search-type").value = "Places";
  search();
  $("#query").focus();
};
actions.record = async (b) => {
  if (recorder?.state === "recording") {
    recorder.stop();
    return;
  }
  const target = draft;
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      throw Error(
        "Recording needs a supported browser on localhost or HTTPS. You can upload an audio file.",
      );
    recordStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (draft !== target) {
      recordStream.getTracks().forEach((t) => t.stop());
      return;
    }
    recorder = new MediaRecorder(recordStream);
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      recordStream.getTracks().forEach((t) => t.stop());
      if (draft !== target) return;
      const blob = new Blob(chunks, { type: recorder.mimeType });
      draft.media.push({ id: uid(), type: blob.type, blob, name: "Voice recording" });
      b.textContent = "Record voice";
      $("#record-info").textContent = "Recording attached.";
      previewFiles();
    };
    recorder.start();
    b.textContent = "Stop recording";
    $("#record-info").textContent = "Recording…";
  } catch (err) {
    $("#record-info").textContent = err.message;
  }
};
// Validate, choose a color, save once, then update the map and offer Undo.
async function saveEditor(e) {
  e.preventDefault();
  const f = e.target,
    err = $("#editor-error");
  err.textContent = "";
  if (writing || f.dataset.saving) return;
  if (!draft.point) {
    err.textContent = "Use Find place or pick a point on the map.";
    return;
  }
  if (
    !f.location.value.trim() ||
    !f.date.value ||
    f.date.value > localDate() ||
    (!f.text.value.trim() && !draft.media.length)
  ) {
    err.textContent = "Choose a location and date, and add text or a media file.";
    return;
  }
  if (recorder?.state === "recording") {
    err.textContent = "Stop recording before saving.";
    return;
  }
  const shared = readSharing(f);
  if (shared.error) {
    err.textContent = shared.error;
    return;
  }
  f.dataset.saving = "1";
  const submit = f.querySelector("[type=submit]");
  submit.disabled = true;
  submit.textContent = "Saving…";
  const d = draft,
    old = d.original,
    point = { ...d.point, name: f.location.value.trim() };
  const existing = journal.places.find(
    (p) =>
      p.name.toLowerCase() === point.name.toLowerCase() &&
      Math.abs(p.lat - point.lat) < 0.00001 &&
      Math.abs(p.lng - point.lng) < 0.00001,
  );
  if (existing) point.id = existing.id;
  const previousJournal = journal;
  const chosen = f.useColor.checked ? f.custom.value : "",
    em = f.emotion.value;
  try {
    const photo = await photoHue(d.media);
    const m = {
      ...old,
      id: d.id || uid(),
      ownerId: ownerOf(old || { ownerId: actor }),
      placeId: point.id,
      date: f.date.value,
      title: f.title.value.trim(),
      text: f.text.value.trim(),
      media: [...d.media],
      emotion: em,
      customColor: chosen,
      photoColor: photo,
      colorSource: chosen
        ? "custom"
        : em
          ? "emotion"
          : photo
            ? "photo"
            : user()?.color
              ? "profile"
              : "default",
      color: chosen || journal.palette[em] || photo || user()?.color || "#b88d74",
      people: csv(f.people.value),
      tags: csv(f.tags.value),
      milestone: f.milestone.checked,
      collections: new FormData(f).getAll("collection"),
      unlock: f.unlock.value,
      ...shared.fields,
    };
    const repeated = live().some((x) => x.placeId === point.id && x.id !== m.id && canSee(x));
    await commit((j) => {
      if (!j.places.some((p) => p.id === point.id)) j.places.push(point);
      else if (point.id.startsWith("point-"))
        Object.assign(
          j.places.find((p) => p.id === point.id),
          point,
        );
      const idx = j.memories.findIndex((x) => x.id === m.id);
      if (idx < 0) j.memories.push(m);
      else j.memories[idx] = m;
      storeInvites(j, m, shared.invitees, shared.grant);
    });
    draft = null;
    selectingLocation = false;
    closeDock(true);
    const [x, y] = project(point.lng, point.lat),
      r = rect();
    if (x < 24 || y < 24 || x > r.width - 24 || y > r.height - 24) focusPlace(point);
    refresh(old ? "" : point.id);
    const visible = eligible().some((a) => a.id === m.id);
    if (m.unlock && m.unlock > localDate())
      toast("Time capsule saved for " + shortDate(m.unlock) + ".");
    else if (!visible)
      toast("Saved outside the current map filters.", "Reveal", () => {
        clearContext();
        refresh();
        showPlace(point.id);
      });
    else
      toast(
        old
          ? "Memory updated."
          : repeated
            ? "Another memory added here."
            : "Your first memory here.",
        "Undo",
        async () => {
          if (journal.revision !== previousJournal.revision + 1) {
            toast("The journal has changed since this save.");
            return;
          }
          await commit((j) => Object.assign(j, structuredClone(previousJournal)));
          refresh();
        },
      );
  } catch (error) {
    err.textContent = error.message;
    delete f.dataset.saving;
    submit.disabled = false;
    submit.textContent = "Save memory";
  }
}
function stopPreview(fade = false) {
  clearTimeout(previewTimer);
  const player = previewPlayer;
  previewPlayer = null;
  if (!player) return;
  if (!fade) {
    player.pause();
    return;
  }
  const initial = player.volume,
    started = performance.now();
  function down(t) {
    player.volume = Math.max(0, initial * (1 - (t - started) / 250));
    if (player.volume > 0) requestAnimationFrame(down);
    else player.pause();
  }
  requestAnimationFrame(down);
}
function previewSound(placeId, date = "") {
  if (!audioPermission || state.mute) return;
  stopPreview();
  previewTimer = setTimeout(() => {
    // Timeline previews belong to the selected occurrence date. Hover belongs to a place.
    const records = eligible().filter(m => date ? m.date === date : m.placeId === placeId);
    if (date) records.reverse();
    const a = records.flatMap((m) => m.media)
      .find((a) => /^(audio|video)\//.test(a.type));
    if (!a) return;
    stopAllMedia();
    const player = new Audio(blobURL(a.blob));
    previewPlayer = player;
    player.volume = 0;
    player
      .play()
      .then(() => {
        const start = performance.now();
        function up(t) {
          if (previewPlayer !== player) return;
          player.volume = limit((t - start) / 250, 0, 1);
          if (player.volume < 1) requestAnimationFrame(up);
        }
        requestAnimationFrame(up);
      })
      .catch(() => {});
  }, 300);
}
function stopAllMedia() {
  stopPreview();
  for (const el of $$("audio,video")) el.pause();
}
function setNavigationExpanded(open) {
  $("#app").classList.toggle("compact", !open);
  const toggle = $("#brand");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.title = open ? "Collapse navigation" : "Expand navigation";
  toggle.setAttribute("aria-label", toggle.title);
  toggle.innerHTML = icon("collapse") + "<span>Browse</span>";
}
function setTimelineExpanded(open) {
  $("#time-controls").hidden = !open;
  const toggle = $("#time-toggle");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.title = open ? "Collapse timeline" : "Expand timeline";
  toggle.setAttribute("aria-label", toggle.title);
}
function setSearchExpanded(open) {
  $("#toolbar").classList.toggle("search-open", open);
  $("#search-toggle").setAttribute("aria-expanded", String(open));
  $("#search-toggle").setAttribute("aria-label", open ? "Close search" : "Open search");
  if (!open) actions["close-search"]();
}
function setup() {
  window.addEventListener("unhandledrejection", (e) => {
    toast(e.reason?.message || "The change could not be saved. Please retry.");
  });
  icons();
  drawOpening();
  addEventListener("resize", drawOpening);
  document.fonts.ready.then(drawOpening);
  bindMap();
  const demoEntry = $("#continue"), personalEntry = $("#personal-entry");
  demoEntry.onclick = async () => {
    demoEntry.disabled = personalEntry.disabled = true;
    try {
      await switchJournal("classroom", "local");
    } finally {
      demoEntry.disabled = personalEntry.disabled = false;
    }
  };
  personalEntry.onclick = () => journal.profile ? startJournal() : profileForm(true);
  // Keep the chapter title readable until the audience starts exploring the map.
  for (const event of ["pointerdown", "keydown", "wheel", "click"]) {
    $("#app").addEventListener(event, () => { $("#story-title").hidden = true; }, { passive: true });
  }
  $("#brand").onclick = () => setNavigationExpanded($("#app").classList.contains("compact"));
  $("#time-toggle").onclick = () => setTimelineExpanded($("#time-controls").hidden);
  $("#search-toggle").onclick = () => {
    const open = !$("#toolbar").classList.contains("search-open");
    setSearchExpanded(open);
    if (open) $("#query").focus();
  };
  $("#recenter").onclick = () => {
    if (state.region) focusPlace(state.region, state.region.countryOnly ? 4 : 13);
    else state.camera = { lat: 20, lng: 0, zoom: 1.5 };
    drawMap();
  };
  $("#search-form").onsubmit = (e) => {
    e.preventDefault();
    search();
  };
  $("#query").oninput = (e) => {
    if ($("#search-type").value !== "Places") return;
    if (!e.isComposing && e.target.value.trim()) search(450);
    else actions["close-search"]();
  };
  $("#search-type").onchange = () => {
    $("#query").placeholder =
      $("#search-type").value === "Places" ? "Find a place" : "Find a memory";
    actions["close-search"]();
  };
  $("#add").onclick = () => openEditor();
  $("#filter").onclick = filterForm;
  $("#inspire").onclick = () => inspiration();
  $("#profile").onclick = () => setPage("Profile");
  $("#annual").onclick = () => setPage("Year in review");
  $("#scrub").oninput = (e) => {
    haltReplay();
    scrubTo(timelineDates()[+e.target.value]);
  };
  $("#now").onclick = () => {
    haltReplay();
    scrubTo("");
  };
  $("#play").onclick = playTimeline;
  $("#mute").onclick = () => {
    state.mute = !state.mute;
    audioPermission = !state.mute;
    if (state.mute) stopAllMedia();
    for (const a of $$("audio,video")) a.muted = state.mute;
    refresh();
  };
  document.addEventListener(
    "play",
    (e) => {
      if (!["AUDIO", "VIDEO"].includes(e.target.tagName)) return;
      stopPreview();
      for (const m of $$("audio,video")) if (m !== e.target) m.pause();
    },
    true,
  );
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act],[data-view]");
    if (!b) return;
    try {
      if (b.dataset.view) setPage(b.dataset.view);
      else await actions[b.dataset.act]?.(b);
    } catch (err) {
      toast(err.message);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || $("#dialog").open) return;
    if ($("#immersive")) actions["exit-emblem"]();
    else if (!$("#results").hidden) { actions["close-search"](); $("#query").focus(); }
    else if ($("#toolbar").classList.contains("search-open")) { setSearchExpanded(false); $("#search-toggle").focus(); }
    else if (!$("#app").classList.contains("compact")) { setNavigationExpanded(false); $("#brand").focus(); }
    else if (!$("#dock").hidden) actions["close-dock"]();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      haltReplay();
      stopAllMedia();
    }
  });
  openJournal()
    .then(async () => {
      if (journal.memories.some((m) => m.deletedAt && Date.now() - m.deletedAt >= 30 * 86400000))
        await commit(() => {});
      personalEntry.textContent = journal.profile ? "Open my map" : "Choose my city";
      demoEntry.disabled = personalEntry.disabled = false;
    })
    .catch(() => {
      $("#continue").disabled = true;
      toast("Browser storage is unavailable. Allow site storage and reload.");
    });
}
document.addEventListener("DOMContentLoaded", setup);

if ("serviceWorker" in navigator && ["http:", "https:"].includes(location.protocol)) {
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // Opening a downloaded copy still works when the browser disallows offline caching.
  });
}
