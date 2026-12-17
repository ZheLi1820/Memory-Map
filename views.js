"use strict";

const autoCollections = [
  { id: "auto-milestones", title: "Milestones", automatic: true },
  { id: "auto-favorites", title: "Favorites", automatic: true },
];
const editableCollections = () =>
  journal.collections.filter((c) => (c.ownerId || "local") === actor || c.members?.includes(actor));
const allCollections = () => [...editableCollections(), ...autoCollections];
const collectionName = (id) => allCollections().find((c) => c.id === id)?.title || "Collection";
const listCards = (ms) =>
  ms.length
    ? '<div class="grid">' + ms.map(card).join("") + "</div>"
    : '<p class="empty">No memories in this selection.</p>';
const empty = (value) => esc(value) || "None yet";
const countLine = (label, n) =>
  '<div class="module"><div class="stat">' + n + "</div><span>" + esc(label) + "</span></div>";
const monthName = (k) =>
  new Date(k + "-01T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const formatLoc = (id) => placeName(id);
let reportYear = new Date().getFullYear(),
  chapter = 0,
  reportCut = null,
  reportTimer = null;
function renderPage() {
  const ms = eligible(),
    page = $("#page");
  const renders = {
    Calendar: calendarPage,
    Timeline: timelinePage,
    Emotions: emotionsPage,
    People: peoplePage,
    Collections: collectionsPage,
    Profile: profilePage,
    "Year in review": annualPage,
    "Recently Deleted": deletedPage,
  };
  page.classList.toggle("journal-surface", state.view !== "Year in review");
  page.dataset.viewName = state.view;
  const glyph = navigation.find(([name]) => name === state.view)?.[1]
    || ({ Profile: "profile", "Recently Deleted": "delete" })[state.view];
  page.innerHTML = "<h1>" + (glyph ? icon(glyph) : "") + esc(state.view) + "</h1>" + (renders[state.view]?.(ms) || "");
  if (state.view === "People") {
    const search = page.querySelector("[name=friendSearch]");
    if (search)
      search.oninput = () =>
        page
          .querySelectorAll(".friend")
          .forEach(
            (el) => (el.hidden = !el.dataset.name.includes(search.value.trim().toLowerCase())),
          );
  }
  if (state.view === "Year in review") {
    page.querySelector("#year").onchange = (e) => {
      stopReport();
      reportYear = +e.target.value;
      reportCut = chapter === 1 ? "0000" : null;
      renderPage();
    };
    drawAnnual();
  }
}
function calendarPage(ms) {
  const start = new Date(month + "-01T12:00:00"),
    year = start.getFullYear(),
    m = start.getMonth(),
    length = new Date(year, m + 1, 0).getDate();
  let days =
    '<div class="calendar">' +
    ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((x) => "<small>" + x + "</small>").join("") +
    "<span></span>".repeat(start.getDay());
  for (let n = 1; n <= length; n++) {
    const date = month + "-" + String(n).padStart(2, "0"),
      records = ms.filter((m) => m.date === date);
    days +=
      '<button data-act="day" data-date="' +
      date +
      '" aria-label="' +
      esc(shortDate(date)) +
      ", " +
      records.length +
      ' memories" aria-pressed="' +
      (date === selectedDay) +
      '">' +
      n +
      (records.length
        ? '<span class="dot" style="--color:' +
          colorOf(records[0]) +
          '"></span><small>' +
          records.length +
          "</small>"
        : "") +
      "</button>";
  }
  return (
    '<div class="actions">' +
    button("‹", "month", 'data-step="-1" aria-label="Previous month"') +
    "<h3>" +
    monthName(month) +
    "</h3>" +
    button("›", "month", 'data-step="1" aria-label="Next month"') +
    button("Today", "calendar-today") +
    "</div>" +
    days +
    "</div><h3>" +
    shortDate(selectedDay) +
    "</h3>" +
    listCards(ms.filter((m) => m.date === selectedDay))
  );
}
actions.month = (b) => {
  const d = new Date(month + "-01T12:00:00");
  d.setMonth(d.getMonth() + Number(b.dataset.step));
  month = localDate(d).slice(0, 7);
  selectedDay = month + "-01";
  refresh();
};
actions.day = (b) => {
  selectedDay = b.dataset.date;
  refresh();
};
actions["calendar-today"] = () => {
  selectedDay = localDate();
  month = selectedDay.slice(0, 7);
  refresh();
};
function timelinePage(ms) {
  return ms.length
    ? sortedDates(ms)
        .reverse()
        .map((d) => "<h3>" + shortDate(d) + "</h3>" + listCards(ms.filter((m) => m.date === d)))
        .join("")
    : listCards([]);
}
function emotionsPage(ms) {
  return (
    '<div class="grid">' +
    Object.entries(journal.palette)
      .map(
        ([name, color]) =>
          '<section class="module"><h3><span class="swatch" style="--color:' +
          ink(color) +
          '"></span>' +
          esc(name) +
          "</h3><p>" +
          ms.filter((m) => m.emotion === name).length +
          ' memories</p><div class="actions">' +
          button("View on map", "group-map", 'data-key="emotion" data-value="' + name + '"') +
          button("View list", "group-list", 'data-key="emotion" data-value="' + name + '"') +
          button("Edit color", "edit-emotion", 'data-id="' + name + '"') +
          "</div></section>",
      )
      .join("") +
    "</div>"
  );
}
actions["edit-emotion"] = (b) => {
  const name = b.dataset.id;
  modal(
    "<h2>" +
      esc(name) +
      '</h2><form id="palette-edit">' +
      input("Color for future memories", "color", journal.palette[name], "color") +
      "<button>Save color</button></form>",
    () => {
      $("#palette-edit").onsubmit = async (e) => {
        e.preventDefault();
        await commit((j) => (j.palette[name] = e.target.color.value));
        closeModal();
        refresh();
      };
    },
  );
};
function groupView(b, view) {
  state.filters[b.dataset.key] = b.dataset.value;
  setPage(view);
}
actions["group-map"] = (b) => groupView(b, "Map");
actions["group-list"] = (b) => groupView(b, "Timeline");
function peoplePage(ms) {
  const people = tally(ms.flatMap((m) => m.people));
  return (
    '<div class="stack">' +
    socialPeople() +
    '<section class="module"><h3>People in your memories</h3><p class="muted">Names you have tagged in your writing.</p>' +
    people
      .map(
        ([name, n]) =>
          '<div class="row"><b>' +
          esc(name) +
          "</b><small>" +
          n +
          " memories</small>" +
          button("View on map", "group-map", 'data-key="person" data-value="' + esc(name) + '"') +
          "</div>",
      )
      .join("") +
    (people.length ? "" : "<p>No names tagged yet.</p>") +
    "</section></div>"
  );
}
function collectionsPage(ms) {
  return (
    '<div class="actions">' +
    button("New collection", "create-collection", 'class="primary"') +
    '</div><div class="grid">' +
    allCollections()
      .map((c) => {
        const members = ms.filter((m) => matches(m, { collection: c.id }));
        return (
          '<section class="module">' +
          (c.cover ? '<img class="cover" alt="" src="' + blobURL(c.cover) + '">' : "") +
          "<h3>" +
          esc(c.title) +
          "</h3><p>" +
          esc(c.description || "") +
          '</p><p class="meta">' +
          members.length +
          " memories" +
          (c.automatic ? " · Automatic" : "") +
          '</p><div class="actions">' +
          button(
            "Collection map",
            "group-map",
            'data-key="collection" data-value="' + esc(c.id) + '"',
          ) +
          button(
            "View list",
            "group-list",
            'data-key="collection" data-value="' + esc(c.id) + '"',
          ) +
          (!c.automatic
            ? button("Manage", "manage-collection", 'data-id="' + esc(c.id) + '"')
            : "") +
          "</div></section>"
        );
      })
      .join("") +
    "</div>"
  );
}
function collectionForm(c) {
  modal(
    "<h2>" +
      (c ? "Manage collection" : "New collection") +
      '</h2><form id="collection-form">' +
      input("Collection name *", "title", c?.title, "text", "required") +
      '<label class="field">Description<textarea name="desc">' +
      esc(c?.description) +
      "</textarea></label>" +
      input("Cover photo", "cover", "", "file", 'accept="image/*"') +
      "<fieldset><legend>Memories</legend>" +
      live()
        .filter((m) => canSee(m))
        .map(
          (m) =>
            '<label class="row"><input name="memory" type="checkbox" value="' +
            esc(m.id) +
            '" ' +
            (c && m.collections.includes(c.id) ? "checked" : "") +
            ">" +
            esc(titleOf(m)) +
            "</label>",
        )
        .join("") +
      "</fieldset>" +
      (isSample() && (!c || c.ownerId === actor)
        ? "<fieldset><legend>Invite friends to co-manage</legend>" +
          checks(
            friendIds().filter((id) => !c?.members?.includes(id)),
            "invite",
          ) +
          "</fieldset>"
        : "") +
      '<div class="actions"><button class="primary">Save collection</button>' +
      button("Cancel", "dismiss") +
      "</div></form>",
    () => {
      $("#collection-form").onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target,
          fd = new FormData(f),
          id = c?.id || uid(),
          title = f.elements.namedItem("title").value.trim();
        if (!title) return;
        const checked = fd.getAll("memory"),
          allowed = live()
            .filter((m) => canSee(m))
            .map((m) => m.id);
        await commit((j) => {
          const value = {
            ...c,
            id,
            title,
            ownerId: c?.ownerId || actor,
            description: f.desc.value.trim(),
            cover: f.cover.files[0] || c?.cover || null,
            members: c?.members || [],
          };
          const index = j.collections.findIndex((c) => c.id === id);
          if (index < 0) j.collections.push(value);
          else j.collections[index] = value;
          for (const m of j.memories.filter((m) => allowed.includes(m.id))) {
            m.collections = m.collections.filter((x) => x !== id);
            if (checked.includes(m.id)) m.collections.push(id);
          }
          for (const to of fd.getAll("invite"))
            if (
              !j.collectionInvites.some(
                (i) => i.collectionId === id && i.to === to && i.status === "pending",
              )
            )
              j.collectionInvites.push({
                id: uid(),
                collectionId: id,
                to,
                from: actor,
                status: "pending",
              });
        });
        closeModal();
        refresh();
        toast("Collection saved.");
      };
    },
  );
}
actions["create-collection"] = () => collectionForm();
actions["manage-collection"] = (b) => {
  const c = editableCollections().find((c) => c.id === b.dataset.id);
  if (c) collectionForm(c);
};
function personalRecords() {
  return live()
    .filter((m) => canSee(m) && (ownerOf(m) === actor || m.participantIds?.includes(actor)))
    .sort((a, b) => a.date.localeCompare(b.date));
}
const savedColorNames = { "#839e9b": "Sea glass", "#b88986": "Dusty rose", "#d9a54e": "Ochre",
  "#8191b4": "Slate blue", "#c28691": "Rose", "#a4ac75": "Sage" };
const paletteHTML = (entries) =>
   '<div class="palette memory-palette" aria-label="Recorded colors and counts">' +
  entries
    .map(
      ([c, n], index) =>
        '<span><span class="swatch" style="--color:' +
        ink(c) +
        '"></span>' +
        (savedColorNames[c.toLowerCase()] || "Shade " + (index + 1)) +
        " · " +
        n +
        "</span>",
    )
    .join("") +
  "</div>";
function emotionDistribution(entries) {
  if (!entries.length) return "<p>No emotions recorded yet.</p>";
  const total = entries.reduce((sum, entry) => sum + entry[1], 0);
  return '<ul class="emotion-distribution">' + entries.map(([name, count]) =>
    '<li><span>' + esc(name) + '</span><meter aria-label="' + esc(name) +
    '" min="0" max="' + total + '" value="' + count +
    '" style="--hue:' + ink(journal.palette[name]) + '"></meter><b>' + count + '</b></li>'
  ).join("") + "</ul>";
}
function profilePage() {
  const u = user(),
    ms = personalRecords(),
    s = statistics(ms),
    last = ms[0];
  const anniversaries = ms.filter(
    (m) => m.date.slice(5) === localDate().slice(5) && m.date.slice(0, 4) < localDate().slice(0, 4),
  );
  const reminders = (journal.reminders || []).filter(
    (r) => r.owner === actor && r.date <= localDate(),
  );
  return (
    '<div class="heading"><div>' +
    (u.avatar
      ? '<img width="64" height="64" alt="Profile avatar" src="' + blobURL(u.avatar) + '">'
      : "") +
    "<h2>" +
    esc(u.displayName) +
    '</h2><p class="muted">' +
    esc(u.currentRegion) +
    "</p></div>" +
    button("Edit profile", "edit-profile") +
    '</div><section><h3>My journey</h3><div class="grid">' +
    [
      ["Memories", s.count],
      ["Places", s.places],
      ["Cities", s.cities],
      ["Countries", s.countries],
      ["Recorded days", s.days],
    ]
      .map(([k, n]) => countLine(k, n))
      .join("") +
    '</div></section><div class="grid section-gap"><section class="module profile-emotions"><h3>My emotions</h3>' +
    emotionDistribution(s.emotions) +
    "<h4>My recorded palette</h4>" +
    paletteHTML(s.colors) +
    '</section><section class="module"><h3>My connections</h3><p>' +
    s.shared +
    " shared memories</p><p>" +
    empty(
      unique(
        ms
          .filter((m) => m.participantIds?.length > 1)
          .flatMap((m) => m.participantIds.filter((id) => canSee(m, id))),
      )
        .filter((id) => id !== actor)
        .map(sampleName)
        .join(", "),
    ) +
    "</p>" +
    button(
      isSample() ? "Sample members" : "Explore collaboration sample",
      isSample() ? "members" : "sample",
    ) +
    '</section><section class="module"><h3>My history</h3><p>First memory · ' +
    (last ? esc(titleOf(last)) + " · " + shortDate(last.date) : "None yet") +
    "</p><p>Most recorded · " +
    empty(s.most.map(formatLoc).join(", ")) +
    "</p><p>Milestones · " +
    empty(
      ms
        .filter((m) => m.milestone)
        .map(titleOf)
        .join(", "),
    ) +
    "</p><p>" +
    empty(
      s.months
        .sort()
        .map(([k, n]) => monthName(k) + " · " + n)
        .join(", "),
    ) +
    '</p></section><section class="module"><h3>My constellation</h3>' +
    emblemPreview() +
    '<div class="actions">' +
    button("Generate emblem", "emblem") +
    (isSample() && journal.emblems?.[actor]
      ? button("Emblem visibility", "emblem-visibility")
      : "") +
    '</div></section></div><section class="module section-gap"><h3>On this day</h3>' +
    anniversaries
      .map(
        (m) =>
          "<p>" +
          esc(m.participantIds?.length > 1 ? "Shared anniversary · " : "") +
          esc(titleOf(m)) +
          " · " +
          shortDate(m.date) +
          "</p>",
      )
      .join("") +
    (anniversaries.length ? "" : "<p>No past anniversaries today.</p>") +
    reminders
      .map(
        (r) =>
          "<p>Revisit " +
          esc(placeName(r.placeId)) +
          " · " +
          shortDate(r.date) +
          " " +
          button("Done", "done-reminder", 'data-id="' + r.id + '"') +
          "</p>",
      )
      .join("") +
    '</section><div class="actions">' +
    button("Recently Deleted", "deleted") +
    button("Memory jar", "jar") +
    button("Revisit reminder", "reminder") +
    button("Memory book", "book") +
    button("Memory postcard", "postcard") +
    button("Map snapshot", "snapshot") +
    '</div><p class="meta">Stored in this browser · ' +
    (isSample() ? "Fictional collaboration sample" : "Personal journal") +
    "</p>"
  );
}
actions["edit-profile"] = () => profileForm(false);
actions.deleted = () => setPage("Recently Deleted");
function deletedPage() {
  const items = journal.memories.filter(
    (m) => ownerOf(m) === actor && m.deletedAt && Date.now() - m.deletedAt < 30 * 86400000,
  );
  return (
    '<p>Restore memories within 30 days of deletion.</p><div class="stack">' +
    items
      .map(
        (m) =>
          '<article class="card"><h3>' +
          esc(titleOf(m)) +
          "</h3><p>" +
          esc(placeName(m.placeId)) +
          "</p>" +
          button("Restore", "restore", 'data-id="' + m.id + '"') +
          "</article>",
      )
      .join("") +
    (items.length ? "" : "<p>No memories awaiting recovery.</p>") +
    "</div>"
  );
}
actions.restore = (b) => restore(b.dataset.id);
actions.jar = () => {
  const ms = personalRecords().filter((m) => m.date <= localDate());
  if (!ms.length) {
    toast("Add a memory before opening the jar.");
    return;
  }
  showDetail(ms[Math.floor(Math.random() * ms.length)].id);
};
actions.reminder = () => {
  const places = unique(personalRecords().map((m) => m.placeId));
  if (!places.length) {
    toast("Add a memory to set a revisit reminder.");
    return;
  }
  modal(
    '<h2>Revisit reminder</h2><form id="remind"><label class="field">Place<select name="place">' +
      places
        .map((id) => '<option value="' + esc(id) + '">' + esc(placeName(id)) + "</option>")
        .join("") +
      "</select></label>" +
      input("Remind me on", "date", localDate(), "date", "required") +
      "<button>Save reminder</button></form>",
    () => {
      $("#remind").onsubmit = async (e) => {
        e.preventDefault();
        await commit((j) =>
          j.reminders.push({
            id: uid(),
            owner: actor,
            placeId: e.target.place.value,
            date: e.target.date.value,
          }),
        );
        closeModal();
        refresh();
      };
    },
  );
};
actions["done-reminder"] = async (b) => {
  await commit(
    (j) => (j.reminders = j.reminders.filter((r) => r.id !== b.dataset.id || r.owner !== actor)),
  );
  refresh();
};
const chapters = [
  "Annual constellation",
  "Your year on the map",
  "Places you returned to",
  "Emotions in color",
  "Shared memories",
  "A letter to myself",
];
function annualRecords() {
  return personalRecords().filter((m) => +m.date.slice(0, 4) === reportYear);
}
function stopReport() {
  clearInterval(reportTimer);
  reportTimer = null;
}
// Each chapter reads the same authorized, year-specific records.
function annualPage() {
  const years = unique([
    new Date().getFullYear(),
    ...personalRecords().map(m => +m.date.slice(0, 4)),
  ]).sort((a, b) => b - a);
  if (!years.includes(reportYear)) {
    stopReport();
    reportYear = years[0];
    reportCut = null;
  }
  if (chapter === 1 && reportCut === null) reportCut = "0000";
  const records = annualRecords(), s = statistics(records), dates = sortedDates(records);
  const select =
    '<label class="field">Year<select id="year">' +
    years
      .map((y) => "<option " + (y === reportYear ? "selected" : "") + ">" + y + "</option>")
      .join("") +
    "</select></label>";
  let content = "";
  if (chapter < 2) {
    content = '<canvas id="annual-map" aria-label="' + esc(chapters[chapter]) + '"></canvas>';
    if (chapter === 0 && dates.length) {
      content += '<p class="cover-dates">' + shortDate(dates[0]) +
        (dates.length > 1 ? " — " + shortDate(dates.at(-1)) : "") + '</p>';
      const first = records[0];
      content += '<figure class="year-opening"><figcaption>First memory of the year · ' +
        esc(placeName(first.placeId)) + '</figcaption><blockquote>' +
        esc(first.text || titleOf(first)) + '</blockquote></figure>';
    }
    if (chapter === 1) {
      content += '<div class="replay-controls">' +
        button("Play replay", "report-play", dates.length ? "" : "disabled") +
        '<input id="annual-range" aria-label="Annual replay date" type="range" min="0" max="' +
        dates.length + '"' + (dates.length ? "" : " disabled") + '><strong id="annual-date"></strong></div>' +
        '<p id="annual-counts"></p><div id="replay-memory"></div>';
    }
  } else if (chapter === 2) {
    content = "<p>Most recorded days · " + empty(s.mostDays.map(formatLoc).join(", ")) + "</p>";
    const groups = [...byPlace(records)].filter(([, ms]) => sortedDates(ms).length > 1);
    content +=
      groups
        .map(([id, ms]) => {
          const withPhoto = ms.filter((m) => m.media.some((a) => a.type.startsWith("image/")));
          const photoPair = sortedDates(withPhoto).length >= 2;
          const source = photoPair ? withPhoto : ms;
          const first = source[0],
            last = source.at(-1);
          return (
            '<section class="module"><h3>' +
            esc(placeName(id)) +
            "</h3><p>" +
            sortedDates(ms).length +
            ' recorded days</p><div class="grid">' +
            [first, last]
              .map(
                (m) =>
                  "<div><small>" + (m === first ? "Then" : "Now") + "</small><b>" +
                  shortDate(m.date) +
                  "</b><p>" +
                  esc(m.text) +
                  "</p><small>" +
                  esc(m.emotion) +
                  "</small>" +
                  (photoPair ? mediaHTML(m.media.find((a) => a.type.startsWith("image/"))) : "") +
                  "</div>",
              )
              .join("") +
            "</div></section>"
          );
        })
        .join("") || "<p>No place has records on two different dates this year.</p>";
  } else if (chapter === 3) {
    content =
      emotionDistribution(s.emotions) +
      "<p>Most joyful places · " +
      empty(s.happy.map(formatLoc).join(", ")) +
      "</p>" +
      paletteHTML(s.colors) +
      '<div class="month-notes">' + unique(records.map((m) => m.date.slice(0, 7)))
        .map(
          (k) =>
            "<p><b>" +
            monthName(k) +
            "</b> " +
            empty(
              tally(records.filter((m) => m.date.startsWith(k)).map((m) => m.emotion))
                .map(([em, n]) => em + " " + n)
                .join(", "),
            ) +
            "</p>",
        )
        .join("") + "</div>";
  } else if (chapter === 4) {
    const counts = tally(
      records
        .filter((m) => m.participantIds?.length > 1)
        .flatMap((m) => m.participantIds.filter((id) => id !== actor && canSee(m, id))),
    );
    content =
      "<p>" +
      s.shared +
      " shared memories</p>" +
      counts.map(([id, n]) => "<p>" + esc(sampleName(id)) + " · " + n + "</p>").join("");
    const shared = records.filter(m => m.participantIds?.length > 1);
    if (shared.length) content += '<div class="shared-passages">' + shared.map(m =>
      '<figure><figcaption>' + shortDate(m.date) + ' · ' + esc(placeName(m.placeId)) +
      '</figcaption><blockquote>' + esc(m.text || titleOf(m)) + '</blockquote></figure>'
    ).join("") + '</div>';
  } else {
    content =
      '<form id="letter-form"><p class="letter-date">' + reportYear + ' · ' + esc(user().displayName) + '</p><label class="field">Your private letter<textarea id="letter" rows="5">' +
      esc(journal.letters[actor + "|" + reportYear]) +
      "</textarea></label>" +
      button("Save letter", "save-letter", 'class="primary"') +
      '</form><div class="actions">' +
      button("Preview annual map image", "annual-export") +
      "</div>";
  }
  return (
    '<div class="folio-head"><span>' + esc(user().displayName) + '</span>' +
    select +
    '<span class="meta">' +
    (chapter + 1) +
    ' / 6</span></div><section class="folio-chapter chapter-' + chapter + '"><h2>' +
    esc(chapters[chapter]) +
    "</h2>" +
    (!records.length ? "<p>No memories recorded for this year.</p>" : "") +
    content +
    '</section><div class="folio-nav">' +
    button("Previous", "chapter", 'data-step="-1" ' + (chapter === 0 ? "disabled" : "")) +
    button("Next", "chapter", 'data-step="1" ' + (chapter === 5 ? "disabled" : "")) +
    "</div>"
  );
}
actions.chapter = (b) => {
  stopReport();
  chapter = limit(chapter + +b.dataset.step, 0, 5);
  reportCut = chapter === 1 ? "0000" : null;
  renderPage();
  $("#page").scrollTop = 0;
  const heading = $(".folio-chapter h2");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
};
actions["save-letter"] = async () => {
  await commit((j) => (j.letters[actor + "|" + reportYear] = $("#letter").value));
  toast("Letter saved for " + reportYear + ".");
};
function fitCamera(records, w, h) {
  const places = [...byPlace(records).keys()].map(placeOf);
  if (!places.length) return { lat: 20, lng: 0, zoom: 1 };
  const first = places[0],
    xs = places.map((p) => wrap(p.lng - first.lng) / 360),
    ys = places.map((p) => merc(p.lat));
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  return {
    lat: unmerc((y0 + y1) / 2),
    lng: wrap(first.lng + 180 * (x0 + x1)),
    zoom: limit(
      Math.log2(
        Math.min((w * 0.75) / Math.max(0.0002, x1 - x0), (h * 0.7) / Math.max(0.0002, y1 - y0)) /
          256,
      ),
      1,
      14,
    ),
  };
}
// Reports and exports reuse exactly the same projection as the interactive map.
function drawRecordMap(canvas, records, camera, night = false, previous = null, progress = 1, backdrop = null) {
  const w = canvas.clientWidth || 800,
    h = canvas.clientHeight || 420,
    ctx = ctxFor(canvas, w, h),
    c = camera || fitCamera(records, w, h);
  const nodes = nodesFor(records, w, h, c);
  if (backdrop) ctx.drawImage(backdrop, 0, 0, w, h);
  else drawBase(ctx, w, h, c, night ? 1 : 0, nodes);
  if (night) drawThreads(ctx, forest(nodes, Math.min(w * 0.55, 300)));
  if (!night && !masksReady && records.length) {
    watercolorReady.then(() => {
      if (masksReady && canvas.isConnected) drawRecordMap(canvas, records, camera, night, previous, progress, backdrop);
    });
  }
  for (const n of nodes) {
    const color = colorOf(n.ms.at(-1));
    const prior = previous?.get(n.id) || [];
    const oldCount = prior.length,
      oldSize = oldCount ? footprint(oldCount) : 0;
    const size = oldSize + (footprint(n.ms.length) - oldSize) * progress;
    const wash = night ? null : watercolorStamp(n.id, unique(n.ms.map(colorOf)), n.ms.length);
    if (wash) {
      ctx.save();
      if (progress < 1 && oldCount && oldCount !== n.ms.length) {
        const oldWash = watercolorStamp(n.id, unique(prior.map(colorOf)), oldCount);
        ctx.filter = "saturate(" + pigmentSaturation(sortedDates(prior).length) + ")";
        ctx.globalAlpha = 1 - progress;
        ctx.drawImage(oldWash, n.x - oldSize / 2, n.y - oldSize / 2, oldSize, oldSize);
        ctx.globalAlpha = progress;
      }
      ctx.filter = "saturate(" + pigmentSaturation(sortedDates(n.ms).length) + ")";
      ctx.drawImage(wash, n.x - size / 2, n.y - size / 2, size, size);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(n.x, n.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = night ? "#f9f7f0" : color;
    ctx.fill();
    if (n.ms.some((m) => m.milestone)) {
      ctx.setLineDash([3, 2]);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
let lastAnnual = null,
  annualFrame = 0;
function drawAnnual(advance = false) {
  cancelAnimationFrame(annualFrame);
  const canvas = $("#annual-map");
  if (!canvas) return;
  const records = annualRecords(),
    shown = reportCut === null ? records : records.filter((m) => m.date <= reportCut);
  const camera = fitCamera(records, canvas.clientWidth, canvas.clientHeight);
  const animate =
    chapter === 1 &&
    advance &&
    !reduced() &&
    lastAnnual?.year === reportYear &&
    shown.length > lastAnnual.count;
  const previous = animate ? lastAnnual.groups : null;
  lastAnnual = { year: reportYear, count: shown.length, groups: byPlace(shown) };
  // Keep the paper atlas gray and stationary while dated pigments build over it.
  let backdrop = null;
  if (chapter === 1) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    backdrop = document.createElement("canvas");
    const base = ctxFor(backdrop, w, h);
    base.filter = "grayscale(1)";
    drawBase(base, w, h, camera, 0);
  }
  const start = performance.now();
  function frame(now) {
    if (!canvas.isConnected) return;
    const t = animate ? limit((now - start) / 700, 0, 1) : 1;
    drawRecordMap(canvas, shown, camera, chapter === 0, previous, 1 - (1 - t) ** 3, backdrop);
    if (t < 1) annualFrame = requestAnimationFrame(frame);
  }
  frame(start);
  const input = $("#annual-range");
  if (!input) return;
  const dates = sortedDates(records);
  input.value = reportCut === null ? dates.length : dates.filter(date => date <= reportCut).length;
  const day = shown.at(-1)?.date;
  const caption = day ? shortDate(day) : "Before first memory";
  input.setAttribute("aria-valuetext", caption);
  $("#annual-date").textContent = caption;
  const stats = statistics(shown);
  $("#annual-counts").textContent = [
    [stats.count, "memory", "memories"], [stats.places, "place"], [stats.cities, "city", "cities"],
    [stats.countries, "country", "countries"], [stats.repeats, "revisited place"],
  ].map(([n, word, plural]) => n + " " + (n === 1 ? word : plural || word + "s")).join(" · ");
  $("#replay-memory").innerHTML = shown.filter(m => m.date === day).map(m =>
    "<p><b>" + esc(placeName(m.placeId)) + "</b> " + esc(titleOf(m)) + "</p>"
  ).join("");
  const play = document.querySelector('[data-act="report-play"]');
  play.textContent = reportTimer ? "Pause" : reduced() ? "Step replay" : "Play replay";
  input.oninput = () => {
    stopReport();
    reportCut = dates[+input.value - 1] || "0000";
    drawAnnual();
  };
}
actions["report-play"] = () => {
  if (reportTimer) {
    stopReport();
    drawAnnual();
    return;
  }
  const dates = sortedDates(annualRecords());
  if (!dates.length) return;
  if (reduced()) {
    const index = reportCut ? dates.indexOf(reportCut) + 1 : 0;
    reportCut = dates[index % dates.length];
    drawAnnual();
    return;
  }
  let i = reportCut && reportCut !== dates.at(-1) ? Math.max(0, dates.indexOf(reportCut) + 1) : 0;
  reportCut = i ? dates[i - 1] : "0000";
  reportTimer = setInterval(
    () => {
      reportCut = dates[i++];
      if (i >= dates.length) stopReport();
      drawAnnual(true);
    },
    Math.min(1800, Math.max(400, 11000 / dates.length)),
  );
  drawAnnual();
};
function downloadBlob(blob, name) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function exportPreview(ms, label) {
  const records = ms.filter((m) => canSee(m));
  modal(
    "<h2>" +
      esc(label) +
      "</h2><p>This image includes the map and colored locations for " +
      records.length +
      ' visible memories. It can reveal the places you recorded. Review the image before saving.</p><canvas id="export-map"></canvas><div class="actions">' +
      button("Save PNG", "save-png", 'class="primary"') +
      button("Cancel", "dismiss") +
      "</div>",
    () => drawRecordMap($("#export-map"), records, null, false),
  );
}
actions["save-png"] = () =>
  $("#export-map").toBlob((blob) => {
    if (blob) downloadBlob(blob, "memory-map.png");
  });
actions["annual-export"] = () => exportPreview(annualRecords(), "Annual map preview");
actions.snapshot = () => exportPreview(personalRecords(), "Map snapshot");

function chartCategories() {
  const keys = [
    ["All memories", ""],
    ["People", "person"],
    ["Emotions", "emotion"],
    ["Collections", "collection"],
  ];
  return (
    '<div class="chart-tabs">' +
    keys
      .map(([name, key]) =>
        button(
          name,
          "chart-category",
          'data-key="' +
            key +
            '" aria-pressed="' +
            (key ? !!state.filters[key] : !keys.some(([, k]) => k && state.filters[k])) +
            '"',
        ),
      )
      .join("") +
    "</div>"
  );
}
actions["chart-category"] = (b) => {
  const key = b.dataset.key;
  if (!key) {
    for (const k of ["person", "emotion", "collection"]) delete state.filters[k];
    refresh();
    return;
  }
  const data = scoped();
  const choices =
    key === "person"
      ? unique(data.flatMap((m) => m.people)).map((v) => [v, v])
      : key === "emotion"
        ? Object.keys(journal.palette).map((v) => [v, v])
        : allCollections().map((c) => [c.id, c.title]);
  modal(
    "<h2>" +
      esc(b.textContent) +
      '</h2><div class="stack">' +
      (choices.length
        ? choices
            .map(([v, label]) =>
              button(label, "chart-pick", 'data-key="' + key + '" data-value="' + esc(v) + '"'),
            )
            .join("")
        : "<p>No categories recorded here yet.</p>") +
      button("Close", "dismiss") +
      "</div>",
  );
};
actions["chart-pick"] = (b) => {
  state.filters[b.dataset.key] = b.dataset.value;
  closeModal();
  refresh();
};
function announceDates() {
  const today = localDate(),
    key = "memory-map-date-" + journalKey + "-" + actor + "-" + today;
  const anniversary = personalRecords().some(
    (m) => m.date.slice(5) === today.slice(5) && m.date.slice(0, 4) < today.slice(0, 4),
  );
  const revisit = journal.reminders.some((r) => r.owner === actor && r.date <= today);
  if (!anniversary && !revisit) return;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "shown");
  } catch {}
  toast(
    anniversary ? "A memory anniversary falls on this day." : "A place is due for a revisit.",
    "View",
    () => setPage("Profile"),
  );
}
