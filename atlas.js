"use strict";

// Web Mercator gives the base geography, stars and editable points one coordinate system.
const limit = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const wrap = (lng) => ((((lng + 180) % 360) + 360) % 360) - 180;
const merc = (lat) =>
  Math.log(Math.tan(Math.PI / 4 + (limit(lat, -85, 85) * Math.PI) / 360)) / (2 * Math.PI);
const unmerc = (y) => ((2 * Math.atan(Math.exp(y * 2 * Math.PI)) - Math.PI / 2) * 180) / Math.PI;
const scaleAt = (z) => 256 * 2 ** z;
const rect = () => $("#map-wrap").getBoundingClientRect();
function project(lng, lat, w = rect().width, h = rect().height, c = state.camera) {
  const s = scaleAt(c.zoom);
  return [w / 2 + (wrap(lng - c.lng) * s) / 360, h / 2 + (merc(c.lat) - merc(lat)) * s];
}
function unproject(x, y, w = rect().width, h = rect().height, c = state.camera) {
  const s = scaleAt(c.zoom);
  return {
    lng: wrap(c.lng + ((x - w / 2) * 360) / s),
    lat: limit(unmerc(merc(c.lat) - (y - h / 2) / s), -85, 85),
  };
}
function bounds(line) {
  let a = 180,
    b = 90,
    c = -180,
    d = -90;
  for (const [x, y] of line) {
    a = Math.min(a, x);
    b = Math.min(b, y);
    c = Math.max(c, x);
    d = Math.max(d, y);
  }
  return [a, b, c, d];
}
const worldParts = countries.flatMap(([name, rings]) =>
  rings.map((points) => ({ name, points, box: bounds(points) })),
);
const localParts = boroughs.flatMap(([name, rings]) =>
  rings.map((points) => ({ name, points, box: bounds(points) })),
);
const metroParts = metroLand.map(([name, points]) => ({ name, points, box: bounds(points) }));
const nycLand = [...metroParts, ...localParts];
const roadParts = streets.map(([name, points]) => ({ name, points, box: bounds(points) }));
const regionalStreets = [
  ...roadParts,
  ...eastRiverStreets.map(points => ({ points, box: bounds(points) })),
  ...hudsonStreets.map(([name, points]) => ({ name, points, box: bounds(points) })),
];
// Named Manhattan avenues complement the Census primary and secondary roads.
const avenues = /^(Broadway|(?:[1-9](?:st|nd|rd|th)|1[012]th|Madison|Lexington|Park|Amsterdam|Columbus|Lenox|York) Ave(?: S)?|Ave of the Americas|[EW] (?:14th|23rd|34th|42nd|57th|72nd|86th|96th|125th) St)$/;
const mainRoads = [
  ...nycArterials.map(points => ({ points, box: bounds(points) })),
  ...roadParts.filter(road => avenues.test(road.name)),
];
const ringFeature = rings => ({ rings, box: bounds(rings.flat()) });
const parkFeatures = nycParks.map(ringFeature);
const lakeFeatures = manhattanLakes.map(ringFeature);

const landmarks = [
  ["Washington Square Park", 40.7308, -73.9973],
  ["Bryant Park", 40.7536, -73.9832],
  ["Central Park", 40.7812, -73.9665],
  ["Times Square", 40.758, -73.9855],
  ["Teachers College", 40.8103, -73.9603],
  ["Columbia University", 40.8075, -73.9626],
  ["Grand Central Terminal", 40.7527, -73.9772],
  ["Union Square", 40.7359, -73.9911],
  ["Battery Park", 40.7033, -74.017],
  ["Brooklyn Bridge", 40.7061, -73.9969],
].map(([name, lat, lng]) => ({
  name,
  lat,
  lng,
  city: "New York",
  country: "United States of America",
  id: "ny-" + name,
}));
const cityIndex = cities.map(([name, region, country, lat, lng, minZoom], i) => ({
  id: "city-" + i,
  name,
  region,
  country,
  city: name,
  lat,
  lng,
  minZoom,
}));
const countryIndex = countries.map(([name, rings], i) => {
  const boxes = rings
    .map(bounds)
    .sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]));
  const [x, y, r, t] = boxes[0];
  return {
    id: "country-" + i,
    name,
    country: name,
    lat: (y + t) / 2,
    lng: (x + r) / 2,
    countryOnly: true,
  };
});
function findPlaces(q) {
  q = q.toLowerCase().trim();
  if (!q) return [];
  if (q === "nyc") q = "new york";
  const coord = q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coord && Math.abs(+coord[1]) <= 85 && Math.abs(+coord[2]) <= 180)
    return [customPoint({ lat: +coord[1], lng: +coord[2] })];
  const visiblePlaces = isSample()
    ? journal.places.filter((p) => live().some((m) => m.placeId === p.id && canSee(m)))
    : journal.places;
  const pool = [...visiblePlaces, ...landmarks, ...countryIndex, ...cityIndex];
  const hits = pool.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      [p.name, p.region, p.country].filter(Boolean).join(", ").toLowerCase().includes(q),
  );
  const rank = (p) => (p.name.toLowerCase() === q ? 0 : p.name.toLowerCase().startsWith(q) ? 1 : 2);
  hits.sort((a, b) => rank(a) - rank(b));
  const roads = roadParts
    .filter((r) => r.name && r.name.toLowerCase().includes(q))
    .slice(0, 35)
    .map((r) => {
      const [lng, lat] = r.points[Math.floor(r.points.length / 2)];
      return {
        id: "road-" + r.name,
        name: r.name,
        lat,
        lng,
        city: "New York",
        country: "United States of America",
      };
    });
  return [...new Map([...hits, ...roads].map((p) => [p.id, p])).values()].slice(0, 14);
}
function inside(x, y, points) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
function containing(parts, lng, lat) {
  return parts.find(
    ({ box: [a, b, c, d], points }) =>
      lng >= a && lng <= c && lat >= b && lat <= d && inside(lng, lat, points),
  );
}
function customPoint({ lng, lat }) {
  const borough = containing(localParts, lng, lat);
  const country = borough
    ? "United States of America"
    : containing(worldParts, lng, lat)?.name || "";
  const id = "point-" + lat.toFixed(5) + "," + lng.toFixed(5);
  return placeOf(id) || { id, name: "", lat, lng, city: borough ? "New York" : "", country };
}
function focusPlace(p, zoom) {
  state.camera = {
    lng: p.lng,
    lat: p.lat,
    zoom: zoom ?? (p.countryOnly ? 4 : p.city === "New York" ? 14 : p.city === p.name ? 13 : 15),
  };
}
function ctxFor(canvas, w, h) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
function drawOpening() {
  const canvas = $("#world"),
    { width: w, height: h } = canvas.getBoundingClientRect();
  if (!w || !h) return;
  const ctx = ctxFor(canvas, w, h),
    scale = Math.min(w / 365, h / 148);
  const pos = (x, y) => [w / 2 + x * scale, h / 2 - (y - 15) * scale];
  ctx.strokeStyle = "#e8e6df";
  ctx.lineWidth = 0.65;
  for (let x = -150; x <= 150; x += 30) {
    ctx.beginPath();
    ctx.moveTo(...pos(x, -58));
    ctx.lineTo(...pos(x, 83));
    ctx.stroke();
  }
  for (let y = -45; y <= 75; y += 30) {
    ctx.beginPath();
    ctx.moveTo(...pos(-179, y));
    ctx.lineTo(...pos(179, y));
    ctx.stroke();
  }
  for (const part of worldParts) {
    if (part.name === "Antarctica") continue;
    ctx.beginPath();
    part.points.forEach(([x, y], i) => (i ? ctx.lineTo(...pos(x, y)) : ctx.moveTo(...pos(x, y))));
    ctx.closePath();
    ctx.fillStyle = "#d8d9d1";
    ctx.fill();
    ctx.strokeStyle = "#e9e8e1";
    ctx.stroke();
  }
}
let nightMix = 0,
  transitionFrame = 0,
  gestureFrame = 0;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function blend(a, b, t) {
  return "rgb(" + a.map((n, i) => Math.round(n + (b[i] - n) * t)).join(",") + ")";
}
function transitionMap() {
  cancelAnimationFrame(transitionFrame);
  const start = performance.now(),
    from = nightMix,
    to = state.mode === "Star Chart" ? 1 : 0;
  function frame(now) {
    const t = reduced() ? 1 : limit((now - start) / 1550, 0, 1);
    nightMix = from + (to - from) * t * t * (3 - 2 * t);
    paintMap();
    if (t < 1) transitionFrame = requestAnimationFrame(frame);
  }
  frame(start);
}
// Join nearby points in distance order. Skip cycles and crowded intersections.
function forest(nodes, max = 240) {
  const edges = [],
    pairs = [],
    parent = nodes.map((_, i) => i),
    degree = nodes.map(() => 0);
  const root = (i) => {
    while (parent[i] !== i) i = parent[i];
    return i;
  };
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d <= max) pairs.push({ i, j, d });
    }
  pairs.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
  for (const { i, j } of pairs) {
    const a = root(i),
      b = root(j);
    if (a === b || degree[i] >= 3 || degree[j] >= 3) continue;
    parent[a] = b;
    degree[i]++;
    degree[j]++;
    edges.push([nodes[i], nodes[j]]);
  }
  return edges;
}
function nodesFor(records, w = rect().width, h = rect().height, c = state.camera) {
  return [...byPlace(records)]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, ms]) => {
      const p = placeOf(id),
        [x, y] = project(p.lng, p.lat, w, h, c);
      return { id, ms, p, x, y };
    });
}
let mapTargets = [];
let geographicPaths = {};
// The same Web Mercator camera positions the street tiles and the journal's markers.
const streetTiles = new Map();
function drawCityStreets(ctx, w, h, camera, mix) {
  const z = Math.floor(camera.zoom), count = 2 ** z;
  const size = 256 * 2 ** (camera.zoom - z);
  const left = (camera.lng + 180) / 360 * count - w / (2 * size);
  const top = (0.5 - merc(camera.lat)) * count - h / (2 * size);
  let painted = false;
  ctx.save();
  ctx.filter = "saturate(" + (0.55 - mix * 0.37) + ") brightness(" + (1 - mix * 0.78) + ")";
  for (let y = Math.max(0, Math.floor(top)); y < Math.min(count, Math.ceil(top + h / size)); y++) {
    for (let x = Math.floor(left); x < Math.ceil(left + w / size); x++) {
      const key = z + "/" + ((x % count + count) % count) + "/" + y;
      let tile = streetTiles.get(key);
      if (!tile || (tile.retryAfter && Date.now() >= tile.retryAfter)) {
        tile = new Image();
        tile.onload = queueMap;
        tile.onerror = () => { tile.retryAfter = Date.now() + 60000; };
        tile.crossOrigin = "anonymous";
        tile.src = "https://tile.openstreetmap.org/" + key + ".png";
      }
      streetTiles.delete(key);
      streetTiles.set(key, tile);
      if (tile.complete && tile.naturalWidth) {
        const dx = Math.round((x - left) * size), dy = Math.round((y - top) * size);
        ctx.drawImage(tile, dx, dy, Math.round((x + 1 - left) * size) - dx,
          Math.round((y + 1 - top) * size) - dy);
        painted = true;
      }
    }
  }
  ctx.restore();
  const cacheLimit = Math.max(160, (Math.ceil(w / size) + 1) * (Math.ceil(h / size) + 1));
  while (streetTiles.size > cacheLimit) streetTiles.delete(streetTiles.keys().next().value);
  return painted;
}
function drawBase(ctx, w, h, c, mix, nodes = []) {
  const collect = ctx.canvas.id === "map";
  if (collect) mapTargets = [];
  const s = scaleAt(c.zoom),
    pos = (lng, lat) => project(lng, lat, w, h, c);
  const xRadius = (w * 180) / s,
    upper = unproject(0, 0, w, h, c).lat,
    lower = unproject(0, h, w, h, c).lat;
  const near = ({ box: [a, b, d, e] }) =>
    e >= lower &&
    b <= upper &&
    (xRadius >= 180 || Math.abs(wrap((a + d) / 2 - c.lng)) <= xRadius + (d - a) / 2);
  const ny = c.zoom >= 10 && c.lng > -74.12 && c.lng < -73.75 && c.lat > 40.55 && c.lat < 40.92;
  // Reuse projected paths while the camera holds still during a fade or annual replay.
  const key = [w, h, c.zoom, c.lng, c.lat].join("/");
  if (key !== geographicPaths.key) {
    const yCenter = merc(c.lat);
    function trace(path, points, closed) {
      let last;
      for (const [lng, lat] of points) {
        const x = w / 2 + wrap(lng - c.lng) * s / 360;
        const y = h / 2 + (yCenter - merc(lat)) * s;
        if (last === undefined || Math.abs(x - last) > s / 2) path.moveTo(x, y);
        else path.lineTo(x, y);
        last = x;
      }
      if (closed) path.closePath();
    }
    function polygonPaths(features) {
      return features.filter(near).map(feature => {
        const path = new Path2D();
        for (const ring of feature.rings || [feature.points]) trace(path, ring, true);
        return path;
      });
    }
    function roadPath(features) {
      const path = new Path2D();
      if (c.zoom >= 9) {
        for (const line of features) if (near(line)) trace(path, line.points, false);
      }
      return path;
    }
    const land = polygonPaths(ny ? nycLand : worldParts);
    const landClip = new Path2D();
    if (ny) for (const path of land) landClip.addPath(path);
    geographicPaths = {
      key, land, landClip,
      parks: ny ? polygonPaths(parkFeatures) : [], lakes: ny ? polygonPaths(lakeFeatures) : [],
      streets: roadPath(regionalStreets), main: roadPath(mainRoads),
    };
  }
  const paths = geographicPaths;
  ctx.save();
  const water = ctx.createLinearGradient(0, 0, w * 0.8, h);
  water.addColorStop(0, blend([209, 220, 218], [21, 32, 48], mix));
  water.addColorStop(1, blend([192, 208, 209], [11, 21, 35], mix));
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, w, h);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (ny) {
    // A pale bank underneath the land outlines gives the two rivers a quiet edge.
    ctx.lineWidth = 4.6;
    ctx.strokeStyle = blend([224, 230, 221], [35, 49, 66], mix);
    for (const path of paths.land) ctx.stroke(path);
  }
  const land = ctx.createLinearGradient(0, 0, w * 0.4, h);
  land.addColorStop(0, blend([235, 231, 220], [33, 44, 61], mix));
  land.addColorStop(1, blend([239, 233, 224], [26, 37, 53], mix));
  ctx.fillStyle = land;
  ctx.strokeStyle = blend([191, 194, 179], [50, 64, 78], mix);
  ctx.lineWidth = 0.85;
  for (const path of paths.land) {
    ctx.fill(path);
    ctx.stroke(path);
  }
  ctx.save();
  // Some waterfront parks include jurisdiction over water. Keep their green wash on land.
  if (ny) ctx.clip(paths.landClip);
  ctx.fillStyle = blend([204, 211, 186], [32, 46, 56], mix);
  ctx.strokeStyle = blend([188, 198, 171], [39, 53, 63], mix);
  ctx.lineWidth = 0.65;
  for (const path of paths.parks) {
    ctx.fill(path, "evenodd");
    ctx.stroke(path);
  }
  ctx.restore();
  ctx.fillStyle = water;
  ctx.strokeStyle = blend([181, 196, 192], [48, 64, 76], mix);
  for (const path of paths.lakes) {
    ctx.fill(path, "evenodd");
    ctx.stroke(path);
  }
  const streetWidth = limit(0.9 * 2 ** ((c.zoom - 13) * 0.52), 0.45, 4);
  ctx.lineWidth = streetWidth * (1 - 0.26 * mix);
  ctx.strokeStyle = blend([255, 253, 247], [42, 53, 68], mix);
  ctx.globalAlpha = 0.87 - 0.52 * mix;
  ctx.stroke(paths.streets);
  // A fine warm casing distinguishes avenues without outlining every small street.
  ctx.globalAlpha = 0.68 * (1 - mix);
  ctx.strokeStyle = "#c9c1ae";
  ctx.lineWidth = streetWidth * 2.65 + 0.65;
  if (mix < 1) ctx.stroke(paths.main);
  ctx.globalAlpha = 0.96 - 0.42 * mix;
  ctx.strokeStyle = blend([255, 250, 235], [59, 71, 87], mix);
  ctx.lineWidth = (streetWidth * 2.1 + 0.35) * (1 - 0.55 * mix);
  ctx.stroke(paths.main);
  ctx.restore();
  let hasStreets = false;
  if (collect) {
    const nearNewYork = c.lng >= -74.26 && c.lng <= -73.70 && c.lat >= 40.49 && c.lat <= 40.92;
    const inNewYork = nearNewYork && (containing(localParts, c.lng, c.lat) || !containing(metroParts, c.lng, c.lat));
    // Country searches open at zoom 4. Keep the online map continuous from there to street level.
    if (!inNewYork && c.zoom >= 4 && navigator.onLine && /^https?:$/.test(location.protocol) && state.view === "Map") {
      hasStreets = drawCityStreets(ctx, w, h, c, mix);
    }
    $("#osm-credit").hidden = !hasStreets;
    $("#atlas-credit").hidden = hasStreets;
  }
  const occupied = [];
  function label(name, x, y, size = 12, place = null, area = false) {
    if (!name || x < 5 || x > w - 5 || y < 12 || y > h - 5) return;
    ctx.letterSpacing = area ? "2px" : "0px";
    const river = area && name.endsWith("RIVER");
    ctx.font = (river ? "italic " : "") + size + 'px "Source Sans 3", sans-serif';
    ctx.textAlign = "center";
    const width = ctx.measureText(name).width + 12;
    if (x - width / 2 < 2 || x + width / 2 > w - 2) return;
    if (nodes.some(n => Math.abs(n.x - x) < width / 2 + 5 &&
        n.y > y - size - 6 && n.y < y + 8)) return;
    const cityStreet = size === 11 && c.zoom >= 13 && c.zoom < 14;
    const horizontalGap = cityStreet ? 56 : 15;
    const verticalGap = cityStreet ? 69 : 32;
    if (
      occupied.some((o) => Math.abs(o.x - x) < (width + o.width) / 2 + horizontalGap &&
        Math.abs(o.y - y) < verticalGap)
    )
      return;
    occupied.push({ x, y, width });
    if (collect && place) mapTargets.push({ x, y: y - size / 3, width, height: size + 6, place });
    ctx.lineWidth = 3;
    ctx.strokeStyle = blend([235, 234, 226], [28, 37, 50], mix);
    ctx.strokeText(name, x, y);
    ctx.fillStyle = river ? blend([85, 110, 117], [93, 112, 127], mix)
      : blend(size === 11 ? [119, 117, 105] : [84, 87, 76],
          size === 11 ? [77, 88, 102] : [121, 134, 147], mix);
    ctx.fillText(name, x, y);
    return true;
  }
  // Give saved places priority. The short leader and hit target share the same record.
  if (c.zoom >= 12) {
    for (const { p, x, y } of nodes) {
      if (!p.name || x < 0 || y < 0 || x > w || y > h) continue;
      ctx.font = '13px "Source Sans 3", sans-serif';
      ctx.letterSpacing = "0px";
      const half = ctx.measureText(p.name).width / 2;
      // Put neighboring names on their outward sides before trying alternate rows.
      let nearest = null, distance = Infinity;
      for (const other of nodes) {
        const gap = Math.hypot(other.x - x, other.y - y);
        if (gap > 0 && gap < distance) { nearest = other; distance = gap; }
      }
      const outward = nearest && nearest.x > x ? -1 : 1;
      for (const [side, dy] of [[outward,-8],[outward,22],[-outward,-8],[-outward,22]]) {
        if (!label(p.name, x + side * (half + 12), y + dy, 13, p)) continue;
        ctx.beginPath();
        ctx.moveTo(x + side * 3, y + Math.sign(dy) * 3);
        ctx.lineTo(x + side * 11, y + dy - 4);
        ctx.strokeStyle = blend([137, 139, 126], [98, 113, 131], mix);
        ctx.lineWidth = 0.8;
        ctx.stroke();
        break;
      }
    }
    if (ny) for (const p of landmarks) {
      if (nodes.some(n => Math.abs(n.p.lng - p.lng) < 0.00001 &&
          Math.abs(n.p.lat - p.lat) < 0.00001 && n.p.name === p.name)) continue;
      const [x, y] = pos(p.lng, p.lat);
      label(p.name, x, y - 12, 13, p);
    }
  }
  if (ny && c.zoom <= 14.25) {
    // Regional labels provide orientation at city scale. They carry no memory state.
    for (const [name,lng,lat] of [
      ["MANHATTAN",-73.970,40.764], ["BROOKLYN",-73.948,40.705],
      ["QUEENS",-73.919,40.753], ["JERSEY CITY",-74.064,40.734],
      ["HUDSON RIVER",-74.011,40.755], ["EAST RIVER",-73.970,40.734]
    ]) {
      const [x,y] = pos(lng,lat);
      label(name,x,y,12,null,true);
    }
  }
  if (c.zoom >= 13 && ny) {
    const seen = new Set();
    for (const part of roadParts) {
      if (!near(part) || seen.has(part.name)) continue;
      const [x, y] = pos(...part.points[Math.floor(part.points.length / 2)]);
      if (x > 25 && x < w - 25 && y > 30 && y < h - 30) {
        const [lng, lat] = part.points[Math.floor(part.points.length / 2)];
        label(part.name, x, y, 11, {
          id: "road-" + part.name,
          name: part.name,
          lng,
          lat,
          city: "New York",
          country: "United States of America",
        });
        seen.add(part.name);
      }
    }
  }
  for (const p of c.zoom < 4 ? countryIndex : cityIndex) {
    if (hasStreets) break; // Street tiles already carry city labels.
    if (
      p.minZoom > c.zoom ||
      Math.abs(wrap(p.lng - c.lng)) > xRadius ||
      p.lat < lower ||
      p.lat > upper
    )
      continue;
    label(p.name, ...pos(p.lng, p.lat), c.zoom < 4 ? 11 : 13, p);
  }
  ctx.letterSpacing = "0px";
}
function paintMap() {
  if ($("#app").hidden) return;
  const { width: w, height: h } = rect();
  if (!w || !h) return;
  const ctx = ctxFor($("#map"), w, h);
  const nodes = nodesFor(eligible(), w, h).filter(
    n => n.x > -200 && n.x < w + 200 && n.y > -200 && n.y < h + 200,
  );
  drawBase(ctx, w, h, state.camera, nightMix, nodes);
  if (nightMix > 0.01) {
    drawThreads(ctx, forest(nodes), nightMix);
  }
}
function drawThreads(ctx, edges, opacity = 1) {
  ctx.save();
  ctx.beginPath();
  for (const [a, b] of edges) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(167,190,219," + opacity * 0.09 + ")";
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(204,216,232," + opacity * 0.73 + ")";
  ctx.stroke();
  ctx.restore();
}
function footprint(count) {
  return Math.min(268, 114 + 71 * Math.sqrt(Math.max(0, count - 1)));
}
function pigmentSaturation(days) {
  return Math.min(1.32, 0.88 + 0.16 * (days - 1));
}

// Start with the hand-painted alpha masks. Stable rotations give each place its own wash.
const watercolorMasks = ["01", "02", "03"].map(number => {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--watercolor-mask-" + number);
  const image = new Image();
  image.src = value.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/)?.[0]
    || "assets/masks/watercolor-mask-" + number + ".png";
  return image;
});
let masksReady = false;
const watercolorReady = Promise.all(watercolorMasks.map(image => image.decode())).then(() => {
  masksReady = true;
  queueMap();
}).catch(() => {}); // A missing texture still leaves a selectable colored point.
const paintedWashes = new Map();
// Lift the displayed pigment toward paper while preserving its hue and the saved swatch.
function washTint(hex, alpha) {
  const channels = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16));
  const midpoint = (Math.max(...channels) + Math.min(...channels)) / 2;
  const rgb = channels.map(value => {
    const vivid = limit(midpoint + (value - midpoint) * 1.65, 0, 255);
    return Math.round(vivid * 0.85 + 255 * 0.15);
  });
  return "rgba(" + rgb.join(",") + "," + alpha + ")";
}
function watercolorStamp(id, colors, count) {
  if (!masksReady) return null;
  const coats = Math.min(count, 3);
  const key = [id, coats, ...colors].join("|");
  if (paintedWashes.has(key)) return paintedWashes.get(key);
  const seed = Array.from(id).reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 0);
  const image = document.createElement("canvas");
  const side = 256;
  image.width = image.height = side;
  const brush = image.getContext("2d");
  function dab(index, x, y, width, height, angle, opacity) {
    brush.save();
    brush.translate(side * x, side * y);
    brush.rotate(angle);
    brush.globalAlpha = opacity;
    brush.drawImage(watercolorMasks[(seed + index) % 3], -width / 2, -height / 2, width, height);
    brush.restore();
  }
  const angle = (seed % 360) * Math.PI / 180;
  dab(0, 0.5, 0.5, 245, 226, angle, 0.95);
  dab(1, 0.49, 0.51, 123, 132, angle + 1.4, 0.72);
  if (coats > 1) dab(2, 0.58, 0.44, 176, 148, angle - 0.7, 0.84);
  if (coats > 2) dab(1, 0.41, 0.55, 169, 145, angle + 0.8, 0.77);
  brush.globalCompositeOperation = "source-in";
  const tint = brush.createLinearGradient(70, 150, 186, 106);
  colors.forEach((color, i) => {
    const spans = Math.max(1, colors.length - 1);
    const center = i / spans;
    // A translucent edge lets the paper show through where neighboring hues meet.
    if (i) tint.addColorStop(center - 0.46 / spans, washTint(color, 0.24));
    tint.addColorStop(center, washTint(color, 0.88));
    if (i + 1 < colors.length) tint.addColorStop(center + 0.46 / spans, washTint(color, 0.24));
  });
  brush.fillStyle = tint;
  brush.fillRect(0, 0, side, side);
  if (paintedWashes.size >= 96) paintedWashes.delete(paintedWashes.keys().next().value);
  paintedWashes.set(key, image);
  return image;
}
// Reuse the same button at each place so a growing wash never moves its anchor.
function updateMarkers(newPlace = "") {
  const layer = $("#markers"),
    keep = new Set(),
    visible = byPlace(eligible());
  const records =
    state.mode === "Star Chart"
      ? scoped().filter((m) => !state.cutoff || m.date <= state.cutoff)
      : eligible();
  const nodes = nodesFor(records).filter(
    (n) => n.x >= -42 && n.x <= rect().width + 42 && n.y >= -42 && n.y <= rect().height + 42,
  );
  // At low zoom the count is a navigation target. Each place keeps its own coordinates.
  const clustered = new Set();
  const clusterCenters = [];
  if (state.camera.zoom < 8) {
    const groups = new Map();
    for (const n of nodes) {
      const status = visible.has(n.id) ? "match" : "dim";
      const cell = status + "-" + Math.floor(n.x / 40) + "-" + Math.floor(n.y / 40);
      if (!groups.has(cell)) groups.set(cell, []);
      groups.get(cell).push(n);
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const key = "cluster:" + group.map((n) => n.id).join("|");
      keep.add(key);
      let mark = [...layer.children].find((el) => el.dataset.place === key);
      if (!mark) {
        mark = document.createElement("button");
        mark.dataset.place = key;
        layer.append(mark);
      }
      mark.className = "map-cluster" + (visible.has(group[0].id) ? "" : " dim");
      mark.textContent = group.length;
      mark.setAttribute("aria-label", "Zoom to " + group.length + " places");
      mark.style.left = group.reduce((total, n) => total + n.x, 0) / group.length + "px";
      mark.style.top = group.reduce((total, n) => total + n.y, 0) / group.length + "px";
      clusterCenters.push({ x: parseFloat(mark.style.left), y: parseFloat(mark.style.top) });
      mark.onclick = () => {
        const camera = fitCamera(
          group.flatMap((n) => n.ms),
          rect().width,
          rect().height,
        );
        camera.zoom = Math.max(state.camera.zoom + 1, camera.zoom);
        state.camera = camera;
        drawMap();
      };
      group.forEach((n) => clustered.add(n.id));
    }
  }
  for (const { id, p, ms, x, y } of nodes) {
    if (clustered.has(id)) continue;
    keep.add(id);
    const matched = visible.get(id),
      shown = matched || ms;
    let pin = [...layer.children].find((el) => el.dataset.place === id);
    const fresh = !pin;
    if (!pin) {
      pin = document.createElement("button");
      pin.dataset.place = id;
      pin.innerHTML = '<canvas class="pigment" width="256" height="256" aria-hidden="true"></canvas>';
      layer.append(pin);
      pin.onclick = () => {
        if (selectingLocation) {
          setDraftPoint(p);
          return;
        }
        showPlace(id);
      };
      pin.onpointerenter = () => previewSound(id);
      pin.onpointerleave = () => stopPreview(true);
    }
    const colors = unique(
        shown.flatMap((m) =>
          state.scope === "Our Map"
            ? [
                colorOf(m),
                ...(m.perspectives || [])
                  .filter((p) => p.visibility !== "Only Me" && canSee(m, p.authorId))
                  .map((p) => ink(p.color)),
              ]
            : [colorOf(m)],
        ),
      ),
      days = sortedDates(shown).length;
    const newlySelected = state.selected === id && !pin.classList.contains("selected");
    if (fresh && newPlace === id) pin.dataset.bloomUntil = String(performance.now() + 1500);
    pin.className =
      "pin" +
      (matched ? "" : " dim") +
      (shown.some((m) => m.milestone) ? " milestone" : "") +
      (state.selected === id ? " selected" : "") +
      (+pin.dataset.bloomUntil > performance.now() ? " new" : "");
    pin.title = p.name + " · " + shown.length + " " + (shown.length === 1 ? "memory" : "memories");
    pin.setAttribute("aria-label", pin.title);
    pin.style.left = x + "px";
    pin.style.top = y + "px";
    pin.style.setProperty("--core", state.mode === "Star Chart" ? "#f9f7f0" : colors[0]);
    pin.style.setProperty("--size", footprint(shown.length) + "px");
    pin.style.setProperty("--sat", pigmentSaturation(days));
    const stamp = watercolorStamp(id, colors, shown.length);
    if (stamp && pin.wash !== stamp) {
      const surface = pin.querySelector(".pigment").getContext("2d");
      surface.clearRect(0, 0, stamp.width, stamp.height);
      surface.drawImage(stamp, 0, 0);
      pin.wash = stamp;
    }
    if ((newPlace === id || newlySelected) && shown.some((m) => m.milestone)) {
      const g = document.createElement("span");
      g.className = "glint";
      pin.append(g);
      setTimeout(() => g.remove(), 700);
    }
    renderOrbit(pin, shown);
    if (state.mode === "Star Chart" && pin.querySelector(".orbit")) {
      let nearest = Infinity;
      for (const other of nodes) {
        if (other.id === id || clustered.has(other.id)) continue;
        nearest = Math.min(nearest, Math.hypot(other.x - x, other.y - y));
      }
      // Give each ring half the gap. Clip immediately while its animated width catches up.
      for (const center of clusterCenters) {
        nearest = Math.min(nearest, Math.hypot(center.x - x, center.y - y) - 22);
      }
      const room = Math.min(60, nearest - 9);
      pin.style.setProperty("--orbit-room", Math.max(0, room) + "px");
      pin.style.setProperty("--orbit-clip", (room < 12 ? 0 : Math.min(36, nearest / 2 - 1)) + "px");
    }
  }
  for (const pin of [...layer.children]) if (!keep.has(pin.dataset.place)) pin.remove();
}
function drawMap(newPlace = "") {
  paintMap();
  updateMarkers(newPlace);
}
function queueMap() {
  cancelAnimationFrame(gestureFrame);
  gestureFrame = requestAnimationFrame(() => drawMap());
}
function zoomMap(step, x = rect().width / 2, y = rect().height / 2) {
  const before = unproject(x, y);
  state.camera.zoom = limit(state.camera.zoom + step, 1, 18);
  const after = unproject(x, y);
  state.camera.lng = wrap(state.camera.lng + before.lng - after.lng);
  state.camera.lat = limit(
    unmerc(merc(state.camera.lat) + merc(before.lat) - merc(after.lat)),
    -85,
    85,
  );
  queueMap();
}
function bindMap() {
  window.addEventListener("offline", queueMap);
  window.addEventListener("online", () => {
    for (const [key, tile] of streetTiles) if (tile.retryAfter) streetTiles.delete(key);
    queueMap();
  });
  const canvas = $("#map");
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, c: { ...state.camera } };
  };
  canvas.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const s = scaleAt(drag.c.zoom);
    state.camera.lng = wrap(drag.c.lng - ((e.clientX - drag.x) * 360) / s);
    state.camera.lat = limit(unmerc(merc(drag.c.lat) + (e.clientY - drag.y) / s), -85, 85);
    queueMap();
  };
  canvas.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const click = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4;
    drag = null;
    if (click) {
      const r = rect(),
        loc = unproject(e.clientX - r.left, e.clientY - r.top);
      pickMapPoint(loc);
    }
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onwheel = (e) => {
    e.preventDefault();
    const r = rect();
    zoomMap(e.deltaY < 0 ? 0.45 : -0.45, e.clientX - r.left, e.clientY - r.top);
  };
  canvas.onkeydown = (e) => {
    const offsets = {
      ArrowLeft: [-70, 0],
      ArrowRight: [70, 0],
      ArrowUp: [0, -70],
      ArrowDown: [0, 70],
    };
    if (offsets[e.key]) {
      e.preventDefault();
      const [x, y] = offsets[e.key];
      Object.assign(state.camera, unproject(rect().width / 2 + x, rect().height / 2 + y));
      drawMap();
    }
    if (e.key === "+" || e.key === "=") zoomMap(1);
    if (e.key === "-") zoomMap(-1);
    if (e.key === "Enter") pickMapPoint(state.camera);
  };
  $("#zoom-in").onclick = () => zoomMap(1);
  $("#zoom-out").onclick = () => zoomMap(-1);
  new ResizeObserver(queueMap).observe($("#map-wrap"));
}
function pickMapPoint(loc) {
  const nearest = landmarks.find((p) => {
    const a = project(loc.lng, loc.lat),
      b = project(p.lng, p.lat);
    return state.camera.zoom >= 12 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 10;
  });
  const [x, y] = project(loc.lng, loc.lat);
  const label = mapTargets.find((t) => Math.abs(t.x - x) < t.width / 2 && Math.abs(t.y - y) <= t.height / 2);
  const p = label?.place || nearest || customPoint(loc);
  if (draft) {
    setDraftPoint(p);
    return;
  }
  openEditor(p);
}
