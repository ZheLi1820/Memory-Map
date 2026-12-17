"use strict";

// Sample actors share this browser only. These view rules illustrate the proposed permissions.
const visibility = ["Only Me", "Selected Friends", "All Friends", "Collaborators Only"];
const sampleName = (id) => journal.users?.find((u) => u.id === id)?.displayName || "Member";
function friendship(a, b) {
  return journal.friends?.find((r) => (r.from === a && r.to === b) || (r.from === b && r.to === a));
}
function friendIds(id = actor) {
  return (journal.friends || [])
    .filter((r) => r.status === "accepted" && (r.to === id || r.from === id))
    .map((r) => (r.to === id ? r.from : r.to));
}
function allows(scope, selected, m, viewer) {
  if (viewer === ownerOf(m)) return true;
  if (scope === "Collaborators Only") return m.participantIds?.includes(viewer);
  if (scope === "All Friends") return friendIds(ownerOf(m)).includes(viewer);
  return (
    scope === "Selected Friends" &&
    friendIds(ownerOf(m)).includes(viewer) &&
    selected?.includes(viewer)
  );
}
// A viewer must pass each applicable rule. An invitation alone grants no visibility.
function canSee(m, viewer = actor) {
  if (ownerOf(m) === viewer) return true;
  if (!isSample()) return false;
  const owner = journal.users.find((u) => u.id === ownerOf(m)),
    place = journal.placePermissions?.[ownerOf(m) + "|" + m.placeId];
  return (
    allows(m.privacy, m.selected, m, viewer) &&
    allows(owner?.mapPrivacy || "Only Me", owner?.selected, m, viewer) &&
    allows(place?.scope || "Only Me", place?.selected, m, viewer)
  );
}
function makeSample() {
  const j = blankJournal();
  j.users = sampleFixture.users.map((u) => ({
    ...u,
    color: u.personalColor,
    mapPrivacy: "Collaborators Only",
    selected: [],
  }));
  j.users.push({
    id: "u3",
    displayName: "Jordan",
    currentRegion: "New York",
    color: "#8191b4",
    mapPrivacy: "Only Me",
    selected: [],
  });
  j.places = sampleFixture.places.map((p) => ({ ...p, country: "United States of America" }));
  j.friends = [{ from: "u1", to: "u2", status: "accepted" }];
  j.invites = [];
  j.collectionInvites = [];
  j.placePermissions = {};
  j.notes = {};
  j.memories = sampleFixture.memories.map((m) => ({
    ...m,
    date: m.occurredDate,
    text: m.description,
    title: "",
    media: [],
    color: j.palette[m.emotion],
    tags: [],
    people: [],
    collections: [],
    perspectives: m.perspectives || [],
    comments: [],
    reactions: [],
    supplements: [],
  }));
  for (const m of j.memories.filter(m => m.participantIds.length > 1)) {
    j.placePermissions[m.ownerId + "|" + m.placeId] = { scope: "Collaborators Only", selected: [] };
  }
  j.sampleEdition = 2;
  return j;
}
// Append new fictional entries once. Keep existing edits, deletions and privacy settings.
function extendSample(saved) {
  const edition = makeSample();
  for (const place of edition.places.filter(p => p.id.startsWith("sample-"))) {
    if (!saved.places.some(p => p.id === place.id)) saved.places.push(place);
  }
  for (const event of edition.memories.filter(m => m.id.startsWith("sample-event-"))) {
    if (!saved.memories.some(m => m.id === event.id)) saved.memories.push(event);
  }
  for (const [key, rule] of Object.entries(edition.placePermissions)) {
    if (key.includes("|sample-")) saved.placePermissions[key] ??= rule;
  }
  saved.sampleEdition = edition.sampleEdition;
}
// The classroom opens over Manhattan, between the two parks used in the walkthrough.
const classroomCenter = { name: "New York", city: "New York", lat: 40.743, lng: -73.990 };

async function switchJournal(key, newActor) {
  if (!abandonDraft() || writing) return;
  stopAllMedia();
  haltReplay();
  const stored = await new Promise((resolve, reject) => {
    const r = database.transaction("journal").objectStore("journal").get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  closeModal();
  closeDock(true);
  journalKey = key;
  actor = newActor;
  journal = stored || (key === "sample" ? makeSample() : blankJournal());
  if (!stored && key === "classroom") {
    journal.profile = { displayName: "New York journal", currentRegion: "New York" };
  }
  if (!stored && (isSample() || key === "classroom")) await commit(() => {});
  if (stored && isSample() && (stored.sampleEdition || 1) < 2) await commit(extendSample);
  clearContext();
  state.view = "Map";
  state.region = null;
  state.mode = "Map";
  nightMix = 0;
  cancelAnimationFrame(transitionFrame);
  document.body.classList.remove("night");
  $("#results").hidden = true;
  $("#toast").hidden = true;
  document.querySelector("#dialog-content").replaceChildren();
  if (isSample() || journal.profile) {
    startJournal(key === "classroom" ? classroomCenter : null);
    if (key === "classroom") {
      $("#story-title").hidden = false;
      $("#map").focus({ preventScroll: true });
    }
    if (isSample()) toast("Sample journal · viewing as " + sampleName(actor));
  } else {
    $("#app").hidden = true;
    $("#opening").hidden = false;
    drawOpening();
    profileForm(true);
  }
}
actions.sample = () =>
  modal(
    '<h2>Collaboration sample</h2><p>Explore fictional memories as Alex, Sam or Jordan. Requests, invitations and replies stay in this browser. Anyone using the sample can switch members. Keep personal writing in your own journal.</p><div class="actions">' +
      button("Enter as Alex", "enter-sample", 'class="primary"') +
      button("Back", "dismiss") +
      "</div>",
  );
actions["enter-sample"] = () => switchJournal("sample", "u1");
actions.members = () =>
  modal(
    '<h2>Sample members</h2><p>Switch viewpoints to try both sides of a request. Changes are saved locally.</p><div class="stack">' +
      journal.users
        .map((u) =>
          button(
            u.displayName + (u.id === actor ? " · current member" : ""),
            "switch-member",
            'data-id="' + u.id + '"',
          ),
        )
        .join("") +
      button("Return to personal journal", "personal") +
      button("Close", "dismiss") +
      "</div>",
  );
actions["switch-member"] = (b) => switchJournal("sample", b.dataset.id);
actions.personal = () => switchJournal("personal", "local");
const checks = (list, name, selected = []) =>
  list
    .map(
      (id) =>
        '<label class="row"><input type="checkbox" name="' +
        name +
        '" value="' +
        esc(id) +
        '" ' +
        (selected.includes(id) ? "checked" : "") +
        ">" +
        esc(sampleName(id)) +
        "</label>",
    )
    .join("");
function sharingFields(m) {
  if (!isSample()) return "<p>" + icon("lock") + " Only Me · personal journal</p>";
  const friends = friendIds(),
    invitees = friends.filter((id) => !m?.participantIds?.includes(id));
  return (
    '<label class="field">Memory visibility<select name="privacy">' +
    options(visibility, m?.privacy || "Only Me") +
    "</select></label><fieldset><legend>Selected friends</legend>" +
    checks(friends, "selected", m?.selected) +
    "</fieldset><fieldset><legend>Invite collaborators</legend>" +
    checks(invitees, "invite") +
    '</fieldset><small>Map and place visibility also apply. Accepting an invitation adds a participant.</small><label class="row"><input type="checkbox" name="grantScopes"> Include invited friends at any map or place scope that currently blocks them.</label><small>Widening a scope can make other deliberately shared memories visible to those friends. Each memory still has its own visibility.</small>'
  );
}
function readSharing(f) {
  if (!isSample()) return { fields: { privacy: "Only Me", participantIds: [actor] }, invitees: [] };
  const fd = new FormData(f),
    invitees = fd.getAll("invite"),
    selected = fd.getAll("selected"),
    privacy = f.privacy.value;
  if (
    invitees.length &&
    (privacy === "Only Me" ||
      (privacy === "Selected Friends" && invitees.some((id) => !selected.includes(id))))
  )
    return { error: "Choose visibility that includes each invited friend." };
  const candidate = {
    ownerId: actor,
    placeId: draft.point.id,
    privacy,
    selected,
    participantIds: unique([...(draft.original?.participantIds || [actor]), ...invitees]),
  };
  if (invitees.some((id) => !canSee(candidate, id)) && !f.grantScopes.checked)
    return {
      error:
        "The map or place currently blocks an invited friend. Adjust visibility in People, or explicitly include them below.",
    };
  return {
    fields: { privacy, selected, participantIds: draft.original?.participantIds || [actor] },
    invitees,
    grant: f.grantScopes.checked,
  };
}
function storeInvites(j, m, ids, grant) {
  if (!isSample()) return;
  if (grant && ids.length) {
    const candidate = { ...m, participantIds: unique([...m.participantIds, ...ids]) };
    const owner = j.users.find((u) => u.id === actor);
    if (ids.some((id) => !allows(owner.mapPrivacy, owner.selected, candidate, id))) {
      owner.mapPrivacy = "Selected Friends";
      owner.selected = unique([...(owner.selected || []), ...ids]);
    }
    const key = actor + "|" + m.placeId,
      place = j.placePermissions[key] || { scope: "Only Me", selected: [] };
    if (ids.some((id) => !allows(place.scope, place.selected, candidate, id))) {
      j.placePermissions[key] = {
        scope: "Selected Friends",
        selected: unique([...(place.selected || []), ...ids]),
      };
    }
  }
  for (const to of ids)
    if (!j.invites.some((i) => i.to === to && i.eventId === m.id && i.status === "pending"))
      j.invites.push({ id: uid(), eventId: m.id, from: actor, to, status: "pending" });
}
function memberFilterHTML() {
  if (!isSample() || state.scope !== "Our Map") return "";
  return (
    '<label class="field">Shared member<select name="member"><option value="">All members</option>' +
    journal.users
      .filter((u) => u.id !== actor)
      .map(
        (u) =>
          '<option value="' +
          u.id +
          '" ' +
          (state.filters.member === u.id ? "selected" : "") +
          ">" +
          esc(u.displayName) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function renderOrbit(pin, records) {
  const ids = unique(
    records.flatMap((m) => (m.participantIds?.length > 1 ? m.participantIds : [])),
  ).filter((id) => records.some((m) => m.participantIds?.includes(id) && canSee(m, id)));
  let orbit = pin.querySelector(".orbit");
  if (ids.length < 2) {
    orbit?.parentElement.remove();
    pin.querySelector(".overflow-count")?.remove();
    return;
  }
  if (!orbit) {
    orbit = document.createElement("span");
    orbit.className = "orbit";
    const frame = document.createElement("span");
    frame.className = "orbit-frame";
    frame.append(orbit);
    pin.append(frame);
  }
  const key = ids.join(",") + state.mode;
  if (orbit.dataset.key === key) return;
  orbit.dataset.key = key;
  pin.querySelector(".overflow-count")?.remove();
  if (ids.length > 5) {
    const count = document.createElement("span");
    count.className = "overflow-count";
    count.textContent = "+" + (ids.length - 5);
    pin.append(count);
  }
  orbit.innerHTML =
    ids
      .slice(0, 5)
      .map(
        (id, i) =>
          '<b style="--angle:' +
          (i * 360) / Math.min(ids.length, 5) +
          "deg;--member:" +
          ink(journal.users?.find((u) => u.id === id)?.color) +
          '"></b>',
      )
      .join("") + (ids.length > 5 ? "<small>+" + (ids.length - 5) + "</small>" : "");
}
function permissionControls() {
  const places = journal.places.filter((p) =>
    journal.memories.some((m) => ownerOf(m) === actor && m.placeId === p.id && !m.deletedAt),
  );
  return (
    '<div class="actions">' +
    button("Map visibility", "permissions") +
    (places.length ? button("Place visibility", "place-permissions") : "") +
    "</div>"
  );
}
function permissions(id = "") {
  const value = id
    ? journal.placePermissions[actor + "|" + id]
    : { scope: user().mapPrivacy, selected: user().selected };
  modal(
    "<h2>" +
      esc(id ? placeName(id) : "Map visibility") +
      '</h2><p>Other members must satisfy the map, place and memory settings to open an entry.</p><form id="permission-form"><label class="field">Visibility<select name="scope">' +
      options(visibility, value?.scope || "Only Me") +
      "</select></label>" +
      checks(friendIds(), "selected", value?.selected) +
      '<div class="actions"><button class="primary">Save visibility</button>' +
      button("Cancel", "dismiss") +
      "</div></form>",
    () => {
      $("#permission-form").onsubmit = async (e) => {
        e.preventDefault();
        const scope = e.target.scope.value,
          selected = new FormData(e.target).getAll("selected");
        await commit((j) => {
          if (id) j.placePermissions[actor + "|" + id] = { scope, selected };
          else
            Object.assign(
              j.users.find((u) => u.id === actor),
              { mapPrivacy: scope, selected },
            );
        });
        closeModal();
        refresh();
        toast("Visibility updated.");
      };
    },
  );
}
actions.permissions = () => permissions();
actions["place-permissions"] = () =>
  modal(
    '<h2>Place visibility</h2><div class="stack">' +
      unique(
        live()
          .filter((m) => ownerOf(m) === actor)
          .map((m) => m.placeId),
      )
        .map((id) => button(placeName(id), "place-rule", 'data-id="' + esc(id) + '"'))
        .join("") +
      button("Close", "dismiss") +
      "</div>",
  );
actions["place-rule"] = (b) => permissions(b.dataset.id);
function socialPeople() {
  if (!isSample())
    return (
      '<section class="module"><h3>Friends & shared memories</h3><p>Try friend requests, invitations and individual perspectives in a separate sample journal.</p>' +
      button("Open collaboration sample", "sample") +
      "</section>"
    );
  const requests = journal.friends.filter((r) => r.to === actor && r.status === "pending");
  const inbox = journal.invites.filter(
    (i) => i.to === actor && i.status === "pending" && live().some((m) => m.id === i.eventId),
  );
  const colInbox = journal.collectionInvites.filter(
    (i) => i.to === actor && i.status === "pending",
  );
  const requestButtons = (type, id) =>
    ["Accept", "Decline"]
      .map((label) =>
        button(
          label,
          "respond",
          'data-type="' +
            type +
            '" data-id="' +
            esc(id) +
            '" data-accept="' +
            (label === "Accept") +
            '"',
        ),
      )
      .join("");
  const theirs = live().filter(
    (m) => ownerOf(m) !== actor && canSee(m) && !m.participantIds.includes(actor),
  );
  return (
    '<section class="module"><h3>Sample friends</h3>' +
    button("Switch sample member", "members") +
    input("Find a friend", "friendSearch", "", "search") +
    '<div id="friend-list">' +
    journal.users
      .filter((u) => u.id !== actor)
      .map((u) => {
        const r = friendship(u.id, actor),
          shared = live().filter(
            (m) =>
              canSee(m) &&
              canSee(m, u.id) &&
              m.participantIds.includes(actor) &&
              m.participantIds.includes(u.id),
          );
        let action = button("Add friend", "request", 'data-id="' + u.id + '"');
        if (r?.status === "pending") action = "<span>Request pending</span>";
        if (r?.status === "accepted")
          action = button("Relationship", "relationship", 'data-id="' + u.id + '"');
        return (
          '<div class="friend row" data-name="' +
          esc(u.displayName.toLowerCase()) +
          '"><strong>' +
          esc(u.displayName) +
          "</strong><small>" +
          shared.length +
          " shared memories</small>" +
          action +
          "</div>"
        );
      })
      .join("") +
    "</div>" +
    permissionControls() +
    '</section><section class="module"><h3>Notifications</h3>' +
    requests
      .map(
        (r) =>
          "<p>" +
          esc(sampleName(r.from)) +
          " sent a friend request.</p>" +
          requestButtons("friend", r.from),
      )
      .join("") +
    inbox
      .map(
        (i) =>
          "<p>" +
          esc(sampleName(i.from)) +
          " invited you to a memory.</p>" +
          requestButtons("invite", i.id),
      )
      .join("") +
    colInbox
      .map(
        (i) =>
          "<p>" +
          esc(sampleName(i.from)) +
          " invited you to a collection.</p>" +
          requestButtons("collection", i.id),
      )
      .join("") +
    (!requests.length && !inbox.length && !colInbox.length
      ? '<p class="muted">No pending invitations or requests.</p>'
      : "") +
    (journal.notices || [])
      .filter(
        (n) =>
          n.to === actor && (!n.eventId || live().some((m) => m.id === n.eventId && canSee(m))),
      )
      .slice(-15)
      .reverse()
      .map((n) => "<p>" + esc(sampleName(n.from)) + " " + esc(n.text) + ".</p>")
      .join("") +
    "</section>" +
    (theirs.length
      ? '<section class="module"><h3>Shared with me</h3>' + theirs.map(card).join("") + "</section>"
      : "")
  );
}
actions.request = async (b) => {
  const id = b.dataset.id;
  if (!isSample() || id === actor || friendship(actor, id)?.status === "accepted") return;
  await commit((j) => {
    j.friends = j.friends.filter(
      (r) => !([r.from, r.to].includes(actor) && [r.from, r.to].includes(id)),
    );
    j.friends.push({ from: actor, to: id, status: "pending" });
  });
  refresh();
  toast("Sample friend request sent.");
};
actions.respond = async (b) => {
  const accept = b.dataset.accept === "true",
    id = b.dataset.id,
    type = b.dataset.type;
  await commit((j) => {
    const r =
      type === "friend"
        ? j.friends.find((r) => r.from === id && r.to === actor)
        : type === "invite"
          ? j.invites.find((i) => i.id === id && i.to === actor)
          : j.collectionInvites.find((i) => i.id === id && i.to === actor);
    if (!r || r.status !== "pending") return;
    r.status = accept ? "accepted" : "declined";
    (j.notices ||= []).push({
      to: r.from,
      from: actor,
      text:
        (accept ? "accepted" : "declined") +
        " your " +
        (type === "friend"
          ? "friend request"
          : type === "collection"
            ? "collection invitation"
            : "memory invitation"),
    });
    if (!accept) return;
    if (type === "invite") {
      const m = j.memories.find((m) => m.id === r.eventId);
      if (m) m.participantIds = unique([...m.participantIds, actor]);
    }
    if (type === "collection") {
      const c = j.collections.find((c) => c.id === r.collectionId);
      if (c) c.members = unique([...(c.members || []), actor]);
    }
  });
  refresh();
  toast(accept ? "Accepted in the sample journal." : "Declined in the sample journal.");
};
actions.relationship = (b) => {
  const id = b.dataset.id,
    ms = live().filter(
      (m) =>
        canSee(m) &&
        canSee(m, id) &&
        m.participantIds?.includes(id) &&
        m.participantIds.includes(actor),
    );
  modal(
    "<h2>" +
      esc(sampleName(id)) +
      "</h2>" +
      sharedEmblem(id) +
      "<p>" +
      ms.length +
      " shared memories · " +
      byPlace(ms).size +
      " places</p><p>First shared date · " +
      esc(shortDate(sortedDates(ms)[0]) || "None yet") +
      "</p>" +
      ms.map((m) => "<p>" + esc(titleOf(m)) + "</p>").join("") +
      button("View shared map", "relationship-map", 'data-id="' + esc(id) + '"') +
      button("Close", "dismiss"),
  );
};
actions["relationship-map"] = (b) => {
  closeModal();
  state.scope = "Our Map";
  state.filters = { member: b.dataset.id };
  setPage("Map");
};
function sharedDetailHTML(m) {
  if (!isSample()) return "";
  const active = m.participantIds.includes(actor),
    shared = m.participantIds.length > 1;
  const perspectives = (m.perspectives || []).filter(
    (p) => p.authorId === actor || (active && p.visibility !== "Only Me" && canSee(m, p.authorId)),
  );
  const note = journal.notes[actor + "|" + m.id] || "";
  return (
    (shared
      ? "<h3>Our memory</h3><p>" +
        esc(
          m.participantIds
            .filter((id) => canSee(m, id))
            .map(sampleName)
            .join(" · "),
        ) +
        "</p>"
      : "") +
    (m.supplements || [])
      .map(
        (c) =>
          '<article class="module"><b>' +
          esc(sampleName(c.authorId)) +
          "</b><p>" +
          esc(c.text) +
          "</p>" +
          c.media.map((a) => mediaHTML(a)).join("") +
          "</article>",
      )
      .join("") +
    (shared
      ? "<h3>Individual perspectives</h3>" +
        perspectives
          .map(
            (p) =>
              '<article class="module"><b>' +
              esc(sampleName(p.authorId)) +
              "</b><p>" +
              esc(p.text) +
              '</p><span class="swatch" style="--color:' +
              ink(p.color) +
              '"></span>' +
              esc(p.emotion) +
              "</article>",
          )
          .join("")
      : "") +
    (active
      ? '<div class="actions">' +
        button("My perspective & private note", "perspective") +
        (shared ? button("Add shared detail", "supplement") : "") +
        "</div>"
      : "") +
    (note ? "<details><summary>My private note</summary><p>" + esc(note) + "</p></details>" : "") +
    (shared
      ? "<div><h3>Conversation</h3>" +
        (m.comments || [])
          .map((c) => "<p><b>" + esc(sampleName(c.authorId)) + "</b> " + esc(c.text) + "</p>")
          .join("") +
        "<p>" +
        esc((m.reactions || []).map((r) => sampleName(r.authorId) + " " + r.emoji).join(" · ")) +
        "</p>" +
        '<select id="reaction" aria-label="Emoji reaction"><option value="♥">♥ Love</option><option value="😊">😊 Joy</option><option value="✨">✨ Wonder</option></select>' +
        button("React", "react") +
        button("Comment", "comment") +
        "</div>"
      : "")
  );
}
function currentEvent() {
  return live().find((m) => m.id === currentMemory && canSee(m));
}
actions.perspective = () => {
  const m = currentEvent();
  if (!m?.participantIds.includes(actor)) return;
  const p = m.perspectives?.find((p) => p.authorId === actor) || {};
  modal(
    '<h2>My perspective</h2><form id="persp"><label class="field">My words<textarea name="words">' +
      esc(p.text) +
      '</textarea></label><label class="field">Emotion<select name="emotion"><option></option>' +
      options(Object.keys(journal.palette), p.emotion) +
      "</select></label>" +
      input("My color", "hue", p.color || user().color, "color") +
      '<label class="field">Perspective visibility<select name="visibility">' +
      options(["Participants", "Only Me"], p.visibility) +
      '</select></label><label class="field">Private note · only visible in my sample view<textarea name="note">' +
      esc(journal.notes[actor + "|" + m.id]) +
      '</textarea></label><button class="primary">Save perspective</button></form>',
    () => {
      $("#persp").onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target;
        await commit((j) => {
          const event = j.memories.find((a) => a.id === m.id);
          event.perspectives = (event.perspectives || []).filter((p) => p.authorId !== actor);
          event.perspectives.push({
            authorId: actor,
            text: f.words.value,
            emotion: f.emotion.value,
            color: f.hue.value,
            visibility: f.visibility.value,
          });
          j.notes[actor + "|" + m.id] = f.note.value;
        });
        closeModal();
        refresh();
        showDetail(m.id);
      };
    },
  );
};
actions.supplement = () => {
  const m = currentEvent();
  if (!m?.participantIds.includes(actor)) return;
  modal(
    '<h2>Add shared detail</h2><form id="supp"><label class="field">Event description<textarea name="text"></textarea></label><label class="field">Media<input name="files" type="file" multiple accept="image/*,audio/*,video/*"></label><button class="primary">Add contribution</button></form>',
    () => {
      $("#supp").onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target,
          media = [...f.files.files]
            .filter((a) => /^(image|audio|video)\//.test(a.type))
            .map((blob) => ({ id: uid(), type: blob.type, blob, name: blob.name }));
        if (!media.length && !f.text.value.trim()) return;
        await commit((j) => {
          const event = j.memories.find((a) => a.id === m.id);
          (event.supplements ||= []).push({ authorId: actor, text: f.text.value.trim(), media });
          notifyParticipants(j, event, "added a shared contribution");
        });
        closeModal();
        showDetail(m.id);
      };
    },
  );
};
actions.comment = async () => {
  const m = currentEvent();
  if (!m) return;
  const text = prompt("Add a comment")?.trim();
  if (!text) return;
  await commit((j) => {
    (j.memories.find((a) => a.id === m.id).comments ||= []).push({ authorId: actor, text });
    notifyParticipants(j, m, "commented on a shared memory");
  });
  showDetail(m.id);
};
actions.react = async () => {
  const emoji = $("#reaction").value;
  const m = currentEvent();
  if (!m) return;
  await commit((j) => {
    const e = j.memories.find((a) => a.id === m.id),
      old = (e.reactions || []).some((r) => r.authorId === actor && r.emoji === emoji);
    e.reactions = (e.reactions || []).filter((r) => r.authorId !== actor);
    if (!old) {
      e.reactions.push({ authorId: actor, emoji });
      notifyParticipants(j, e, "reacted to a shared memory");
    }
  });
  showDetail(m.id);
};

function notifyParticipants(j, event, text) {
  for (const id of event.participantIds || [])
    if (id !== actor && canSee(event, id)) {
      (j.notices ||= []).push({ from: actor, to: id, text, eventId: event.id });
    }
}
