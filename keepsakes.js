"use strict";

function emblemSVG(shape) {
  if (!shape) return "";
  return (
    '<svg class="emblem" role="img" aria-label="Saved personal constellation" viewBox="0 0 64 64">' +
    shape.edges
      .map(
        ([i, j]) =>
          '<line x1="' +
          shape.points[i][0] +
          '" y1="' +
          shape.points[i][1] +
          '" x2="' +
          shape.points[j][0] +
          '" y2="' +
          shape.points[j][1] +
          '" stroke="currentColor" stroke-width="1"/>',
      )
      .join("") +
    shape.points
      .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2" fill="currentColor"/>')
      .join("") +
    "</svg>"
  );
}
function emblemPreview() {
  const shape = journal.emblems?.[actor];
  return shape ? emblemSVG(shape) : "<p>No saved emblem yet.</p>";
}
let traceFrame = 0,
  emblemState = null;
actions.emblem = () => {
  const places = unique(personalRecords().map((m) => m.placeId));
  if (!places.length) {
    toast("Add a memory to choose places for your constellation.");
    return;
  }
  modal(
    '<h2>Your constellation</h2><p>Choose up to seven meaningful places. The emblem keeps their relative positions.</p><form id="choose-emblem">' +
      places
        .map(
          (id, i) =>
            '<label class="row"><input type="checkbox" name="place" value="' +
            esc(id) +
            '" ' +
            (i < 5 ? "checked" : "") +
            ">" +
            esc(placeName(id)) +
            "</label>",
        )
        .join("") +
      '<div class="actions"><button class="primary">Trace constellation</button>' +
      button("Cancel", "dismiss") +
      "</div></form>",
    () => {
      $("#choose-emblem").onsubmit = (e) => {
        e.preventDefault();
        const ids = new FormData(e.target).getAll("place");
        if (!ids.length || ids.length > 7) {
          toast("Choose one to seven places.");
          return;
        }
        closeModal();
        traceEmblem(ids);
      };
    },
  );
};
// Normalize the chosen geographic shape for the saved icon while tracing on the actual map.
function traceEmblem(ids) {
  const layer = document.createElement("section");
  layer.id = "immersive";
  layer.setAttribute("aria-label", "Personal constellation");
  layer.innerHTML =
    '<canvas id="trace"></canvas><div class="trace-controls">' +
    button("Back", "exit-emblem") +
    button("Skip animation", "skip-trace") +
    '</div><div id="trace-result" hidden></div>';
  document.body.append(layer);
  $("#app").inert = true;
  const records = personalRecords().filter((m) => ids.includes(m.placeId));
  const canvas = $("#trace"),
    w = canvas.clientWidth,
    h = canvas.clientHeight,
    c = fitCamera(records, w, h);
  const nodes = nodesFor(records, w, h, c),
    edges = forest(nodes, Infinity);
  const xs = nodes.map((n) => n.x),
    ys = nodes.map((n) => n.y),
    dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys),
    scale = 48 / Math.max(dx, dy, 1);
  const shape = {
    points: nodes.map((n) => [
      Math.round(32 + (n.x - (Math.min(...xs) + dx / 2)) * scale),
      Math.round(32 + (n.y - (Math.min(...ys) + dy / 2)) * scale),
    ]),
    edges: edges.map(([a, b]) => [nodes.indexOf(a), nodes.indexOf(b)]),
  };
  const path = [];
  function walk(node, parent) {
    for (const [a, b] of edges) {
      const next = a === node ? b : b === node ? a : null;
      if (!next || next === parent) continue;
      path.push([node, next]);
      walk(next, node);
      path.push([next, node]);
    }
  }
  walk(nodes[0], null);
  const segments = path.map(([a, b]) => ({ a, b, len: Math.hypot(a.x - b.x, a.y - b.y) }));
  while (
    segments.length &&
    path
      .slice(0, segments.length - 1)
      .some(([a, b]) => a === segments.at(-1).b && b === segments.at(-1).a)
  )
    segments.pop();
  const total = segments.reduce((n, s) => n + s.len, 0);
  const background = document.createElement("canvas");
  background.width = w;
  background.height = h;
  drawBase(background.getContext("2d"), w, h, c, 1);
  const start = performance.now();
  emblemState = { shape, places: [...ids], finish: () => frame(start + 5000) };
  function frame(now) {
    cancelAnimationFrame(traceFrame);
    const t = reduced() ? 1 : limit((now - start) / 4150, 0, 1),
      ctx = ctxFor(canvas, w, h);
    ctx.drawImage(background, 0, 0, w, h);
    let remaining = t * total,
      head = nodes[0];
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#a5b6cf";
    for (const { a, b, len } of segments) {
      if (remaining <= 0) break;
      const fraction = len ? Math.min(1, remaining / len) : 1;
      head = { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
      remaining -= len;
    }
    for (const n of nodes) {
      ctx.fillStyle = "#f9f7f0";
      ctx.beginPath();
      ctx.arc(n.x, n.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t < 1) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = "#fff";
      ctx.beginPath();
      ctx.arc(head.x, head.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      traceFrame = requestAnimationFrame(frame);
    } else {
      $("#trace-result").hidden = false;
      $("#trace-result").innerHTML = emblemSVG(shape) + button("Save emblem", "save-emblem");
      layer.querySelector('[data-act="skip-trace"]').hidden = true;
    }
  }
  frame(start);
  layer.querySelector("button").focus();
}
actions["skip-trace"] = () => emblemState?.finish();
actions["exit-emblem"] = () => {
  cancelAnimationFrame(traceFrame);
  emblemState = null;
  $("#immersive")?.remove();
  $("#app").inert = false;
  refresh();
  $('#page [data-act="emblem"]')?.focus();
};
actions["save-emblem"] = async () => {
  if (!emblemState) return;
  await commit((j) => {
    (j.emblems ||= {})[actor] = emblemState.shape;
    (j.emblemSettings ||= {})[actor] = {
      places: emblemState.places,
      scope: "Only Me",
      selected: [],
    };
  });
  actions["exit-emblem"]();
  toast("Emblem saved to your profile.");
};
actions.book = () => {
  const records = personalRecords();
  if (!records.length) {
    toast("Add a memory to start a memory book.");
    return;
  }
  modal(
    '<h2>Memory book</h2><p>Review the entries before printing or saving as PDF. The book includes memory text and the first attached photo when available.</p><div id="book-pages">' +
      records
        .map(
          (m) =>
            '<article class="book-page"><h3>' +
            esc(titleOf(m)) +
            "</h3><p>" +
            esc(placeName(m.placeId)) +
            " · " +
            shortDate(m.date) +
            "</p><p>" +
            esc(m.text) +
            "</p>" +
            (m.media.find((a) => a.type.startsWith("image/"))
              ? mediaHTML(m.media.find((a) => a.type.startsWith("image/")))
              : "") +
            "</article>",
        )
        .join("") +
      '</div><div class="actions">' +
      button("Print or save PDF", "print-book") +
      button("Close", "dismiss") +
      "</div>",
  );
};
actions["print-book"] = () => window.print();
actions.postcard = () => {
  const ms = personalRecords();
  if (!ms.length) {
    toast("Add a memory to make a postcard.");
    return;
  }
  modal(
    '<h2>Memory postcard</h2><label class="field">Memory<select id="post-select">' +
      ms.map((m) => '<option value="' + esc(m.id) + '">' + esc(titleOf(m)) + "</option>").join("") +
      '</select></label><canvas id="postcard-image" aria-label="Postcard preview"></canvas><div class="actions">' +
      button("Save postcard", "save-postcard") +
      button("Close", "dismiss") +
      "</div>",
    () => {
      let sequence = 0;
      async function draw() {
        const ticket = ++sequence,
          m = ms.find((m) => m.id === $("#post-select").value),
          canvas = $("#postcard-image");
        canvas.width = 900;
        canvas.height = 620;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#f5f2eb";
        ctx.fillRect(0, 0, 900, 620);
        const a = m.media.find((a) => a.type.startsWith("image/"));
        if (a) {
          try {
            const img = await createImageBitmap(a.blob);
            if (ticket !== sequence) {
              img.close();
              return;
            }
            const scale = Math.min(820 / img.width, 315 / img.height);
            ctx.drawImage(
              img,
              (900 - img.width * scale) / 2,
              24,
              img.width * scale,
              img.height * scale,
            );
            img.close();
          } catch {
            /* Text remains available for unsupported image formats. */
          }
        } else {
          ctx.save();
          ctx.translate(40, 24);
          ctx.beginPath();
          ctx.rect(0, 0, 820, 315);
          ctx.clip();
          drawBase(ctx, 820, 315, fitCamera([m], 820, 315), 0);
          ctx.fillStyle = colorOf(m);
          ctx.beginPath();
          ctx.arc(410, 157, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = "#292d2b";
        ctx.textAlign = "left";
        ctx.font = '32px "Perpetua Titling MT",serif';
        ctx.fillText(placeName(m.placeId), 40, 398, 820);
        ctx.font = "22px 'Source Sans 3'";
        ctx.fillText(shortDate(m.date), 40, 438);
        const words = (m.text || m.title || "").split(/\s+/);
        let line = "",
          y = 483;
        for (const word of words) {
          if (ctx.measureText(line + " " + word).width > 815 && line) {
            ctx.fillText(line, 40, y, 820);
            y += 32;
            line = "";
            if (y > 579) break;
          }
          line += (line ? " " : "") + word;
        }
        if (y <= 579) ctx.fillText(line, 40, y, 820);
      }
      $("#post-select").onchange = draw;
      draw();
    },
  );
};
actions["save-postcard"] = () =>
  $("#postcard-image").toBlob((b) => {
    if (b) downloadBlob(b, "memory-postcard.png");
  });

function sharedEmblem(owner) {
  const setting = journal.emblemSettings?.[owner];
  if (!setting || !friendIds(owner).includes(actor)) return "";
  if (
    setting.scope !== "All Friends" &&
    !(setting.scope === "Selected Friends" && setting.selected.includes(actor))
  )
    return "";
  if (
    !setting.places.every((id) =>
      live().some((m) => m.placeId === id && canSee(m, owner) && canSee(m, actor)),
    )
  )
    return "";
  return emblemSVG(journal.emblems[owner]);
}
actions["emblem-visibility"] = () => {
  const setting = journal.emblemSettings?.[actor];
  if (!setting) return;
  modal(
    '<h2>Emblem visibility</h2><form id="emblem-access"><label class="field">Share this shape with<select name="scope">' +
      options(["Only Me", "Selected Friends", "All Friends"], setting.scope) +
      "</select></label>" +
      checks(friendIds(), "selected", setting.selected) +
      '<p>Friends must also have access to a memory at every included place. The shared shape contains normalized points.</p><button class="primary">Save visibility</button></form>',
    () => {
      $("#emblem-access").onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target;
        await commit((j) =>
          Object.assign(j.emblemSettings[actor], {
            scope: f.scope.value,
            selected: new FormData(f).getAll("selected"),
          }),
        );
        closeModal();
        toast("Emblem visibility saved.");
      };
    },
  );
};
