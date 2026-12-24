(() => {
  "use strict";

  const say = (en, it) => window.CP_LANGUAGE === "it" ? it : en;
  const $ = (id) => document.getElementById(id);
  const HOME = { lat: 41.9028, lng: 12.4964, zoom: 17 };
  const LEVELS = {
    14: { minZoom: 12, limit: 650, color: "#8c1d16", weight: 2.6 },
    17: { minZoom: 16, limit: 1300, color: "#18235f", weight: 1.2 }
  };
  // Every kind of point: the name written in the data, the file it comes from, its checkbox.
  const KINDS = {
    streetview: { type: "Street View 360", file: "streetview", box: "showStreetView" },
    wayspot: { type: "Wayspot Submission", file: "wayfarer", box: "showWayspots" },
    photo: { type: "Photo Submission", file: "wayfarer", box: "showPhotos" },
    google: { type: "Google Maps Photo", file: "google", box: "showGooglePhotos" },
    video: { type: "Google Maps Video", file: "google", box: "showGoogleVideos" }
  };
  const FILES = {
    streetview: { url: "data/streetview-360.json", keep: (r) => r.panoramaType === "Street View 360" && r.publishStatus === "PUBLISHED" && placed(r) },
    wayfarer: { url: "data/wayfarer-poi.json", keep: placed },
    google: { url: "data/google-photos.json", keep: (r) => r.reviewStatus === "keep" && r.photoId && r.thumbnailUrl }
  };

  const query = new URLSearchParams(location.search);
  const stored = remembered("s2-map-view") || {};
  const map = L.map("map", { minZoom: 3, maxZoom: 20, worldCopyJump: true, preferCanvas: true }).setView(
    [bounded(query.get("lat"), -85, 85, stored.lat ?? HOME.lat), bounded(query.get("lng"), -180, 180, stored.lng ?? HOME.lng)],
    bounded(query.get("z"), 3, 20, stored.zoom ?? HOME.zoom)
  );
  const basemaps = {
    street: L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 20,
      maxNativeZoom: 19,
      className: "printed",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }),
    satellite: L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 20,
      maxNativeZoom: 19,
      attribution: "Tiles &copy; Esri, Vantor, Earthstar Geographics, and the GIS User Community"
    })
  };
  const pane = (name, z) => { map.createPane(name).style.zIndex = z; return name; };
  const ink = (name, z) => ({ pane: pane(name, z), renderer: L.canvas({ pane: name, padding: 0.35 }), interactive: false });
  const pens = { 17: ink("s2L17", 440), 14: ink("s2L14", 450), chosen: ink("s2Chosen", 460) };
  const pointsPane = pane("points", 470);
  const cells = L.layerGroup().addTo(map), chosen = L.layerGroup().addTo(map), here = L.layerGroup().addTo(map), points = L.layerGroup().addTo(map);
  let basemap = remembered("s2-map-paper") === "satellite" ? "satellite" : "street";
  let selected = map.getCenter(), drawing = 0, shown = 48;

  basemaps[basemap].addTo(map);
  L.control.scale({ imperial: false }).addTo(map);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  $("basemap").value = basemap;
  choose(selected);
  schedule();
  refresh("streetview");

  // --- cells -------------------------------------------------------------

  function schedule() {
    cancelAnimationFrame(drawing);
    drawing = requestAnimationFrame(drawCells);
  }

  function drawCells() {
    const zoom = map.getZoom(), counts = {};
    cells.clearLayers();
    for (const level of [14, 17]) {
      const { minZoom, limit, color, weight } = LEVELS[level];
      if (!$(`showL${level}`).checked || zoom < minZoom) continue;
      const visible = visibleCells(level, limit), lines = visible.map((cell) => {
        const border = unwrap(cell.boundary(level === 14 ? 8 : 4));
        return [...border, border[0]];
      });
      const opacity = Number($("gridOpacity").value) / 100;
      L.polyline(lines, { ...pens[level], color: "#fffefa", weight: weight + 2.4, opacity: opacity * 0.75 }).addTo(cells);
      L.polyline(lines, { ...pens[level], color, weight, opacity }).addTo(cells);
      counts[level] = visible.length;
    }
    const parts = [14, 17].filter((level) => counts[level]).map((level) => `${counts[level]} ${say("of level", "di livello")} ${level}`);
    const far = [14, 17].filter((level) => $(`showL${level}`).checked && zoom < LEVELS[level].minZoom);
    $("mapStatus").textContent = (parts.length ? say("Cells in view: ", "Celle in vista: ") + parts.join(", ") + "." : "")
      + (far.length ? ` ${say("Zoom in to see level", "Ingrandisci per vedere il livello")} ${far[0]}.` : "");
  }

  function visibleCells(level, limit) {
    const area = map.getBounds().pad(0.15), queue = [S2Grid.Cell.fromLatLng(map.getCenter(), level)], seen = new Set(), found = [];
    for (let k = 0; k < queue.length && found.length < limit; k += 1) {
      const cell = queue[k], key = cell.key();
      if (seen.has(key)) continue;
      seen.add(key);
      if (!area.intersects(L.latLngBounds(unwrap(cell.corners())))) continue;
      found.push(cell);
      cell.neighbors().forEach((neighbor) => { if (!seen.has(neighbor.key())) queue.push(neighbor); });
    }
    return found;
  }

  function choose(latlng) {
    selected = L.latLng(latlng.lat, normalized(latlng.lng));
    const small = S2Grid.Cell.fromLatLng(selected, 17), large = small.parent(14);
    chosen.clearLayers();
    for (const [cell, level, fillOpacity] of [[large, 14, 0.05], [small, 17, 0.16]]) {
      const { color, weight } = LEVELS[level];
      L.polygon(unwrap(cell.boundary(10)), { ...pens.chosen, color, weight: weight + 1, fillColor: color, fillOpacity }).addTo(chosen);
    }
    $("selectedPoint").textContent = `${selected.lat.toFixed(6)}, ${selected.lng.toFixed(6)}`;
    $("cellL14").textContent = `${large.address()}, ${large.token()}`;
    $("cellL17").textContent = `${small.address()}, ${small.token()}`;
  }

  // --- points ------------------------------------------------------------

  function load(name) {
    const file = FILES[name];
    return file.ready ||= (async () => {
      const response = await fetch(file.url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      file.records = (await response.json()).records.filter(file.keep);
    })();
  }

  async function refresh(kind) {
    const { file, box } = KINDS[kind];
    if ($(box).checked && !FILES[file].records) {
      $("pointStatus").textContent = say("Loading the points…", "Carico i punti…");
      try {
        await load(file);
      } catch {
        FILES[file].ready = null;
        $(box).checked = false;
        $("pointStatus").textContent = say("The points could not load: tick the box to try again.", "I punti non si sono caricati: rimetti la spunta per riprovare.");
        return;
      }
    }
    drawPoints();
  }

  const inView = (kind) => $(KINDS[kind].box).checked ? records(kind).filter(placed) : [];
  function records(kind) {
    const { file, type } = KINDS[kind];
    return (FILES[file].records || []).filter((r) => (r.submissionType || r.panoramaType) === type);
  }

  function drawPoints() {
    points.clearLayers();
    let total = 0;
    for (const kind of Object.keys(KINDS)) {
      const list = inView(kind);
      total += list.length;
      for (const group of grouped(kind, list)) {
        const at = kind === "streetview" ? centre(group) : place(group[0]);
        L.marker(at, { pane: pointsPane, icon: sign(kind, group.length), title: group.length === 1 ? group[0].title : `${group.length}`, alt: group[0].title || "" })
          .bindPopup(() => card(kind, group), { minWidth: 230, maxWidth: 260 })
          .on("click", () => choose(L.latLng(at)))
          .addTo(points);
      }
    }
    $("pointStatus").textContent = `${say("Points on the map:", "Punti sulla mappa:")} ${total}.`;
    $("fitPoints").disabled = !total;
  }

  function grouped(kind, list) {
    if (kind === "wayspot" || kind === "photo") return list.map((r) => [r]);
    const groups = new Map(), zoom = map.getZoom(), size = zoom < 9 ? 56 : 44;
    for (const r of list) {
      const p = kind === "streetview" && zoom < 15 && map.project(place(r), zoom);
      const key = p ? `${Math.floor(p.x / size)},${Math.floor(p.y / size)}` : place(r).map((x) => x.toFixed(7)).join();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    return [...groups.values()].map((group) => kind === "streetview" ? group : group.sort((a, b) => b.views - a.views));
  }

  function sign(kind, count) {
    const size = count > 1 ? 26 : 16;
    return L.divIcon({ className: `sign ${kind}${count > 1 ? " many" : ""}`, html: count > 1 ? `<b>${count}</b>` : "", iconSize: [size, size] });
  }

  function card(kind, group) {
    const first = group[0], box = make("div", "card");
    const add = (tag, text, more) => text && box.append(make(tag, "", text, more));
    if (kind === "streetview") {
      add("h3", group.length === 1 ? say("360° panorama", "Panorama a 360°") : `${group.length} ${say("panoramas at 360°", "panorami a 360°")}`);
      if (group.length > 8) {
        const closer = make("button", "link", say("Zoom in to separate them", "Ingrandisci per separarli"));
        closer.type = "button";
        closer.addEventListener("click", () => {
          map.closePopup();
          map.fitBounds(L.latLngBounds(group.map(place)), { padding: [48, 48], maxZoom: Math.min(16, map.getZoom() + 4) });
        });
        box.append(closer);
      } else {
        box.append(pictures(group.map((r) => [r.thumbnailUrl, r.shareLink, String(r.captureTime || r.uploadTime || "").slice(0, 10)])));
      }
    } else if (kind === "google" || kind === "video") {
      const views = group.reduce((sum, r) => sum + Number(r.views || 0), 0);
      add("h3", first.placeLabel || first.title);
      box.append(pictures(group.slice(0, 12).map((r) => [r.thumbnailUrl, r.thumbnailUrl, r.duration || ""])));
      add("p", `${group.length > 12 ? `${group.length} ${say("in all", "in tutto")}, ` : ""}${views.toLocaleString()} ${say("views", "visualizzazioni")}`);
      box.append(outside(first.placeUrl || googlePlace(first), "Google Maps"));
    } else {
      add("h3", first.title);
      box.append(pictures([first.submittedPhotoUrl, first.mainSubmissionPhotoUrl, first.supportingPhotoUrl].filter(Boolean).map((url) => [url, url, ""])));
      add("p", [first.submissionDate, first.address || first.locality].filter(Boolean).join(", "));
      add("p", first.description);
      add("p", first.supportingInformation);
    }
    return box;
  }

  function pictures(list) {
    const box = make("div", "pictures");
    for (const [src, href, note] of list) {
      const link = outside(href || src, ""), image = make("img", "", "", { src, alt: "", loading: "lazy", decoding: "async" });
      image.addEventListener("error", () => { // Old previews expire: keep the link only if it leads somewhere else.
        if (!href || href === src) link.remove();
        else image.replaceWith(note ? "" : say("Open", "Apri"));
      });
      link.append(image, note);
      box.append(link);
    }
    return box;
  }

  // --- all the Google Maps photos and videos -------------------------------

  $("gallery").addEventListener("toggle", async () => {
    if (!$("gallery").open || FILES.google.records) return;
    try { await load("google"); drawGallery(); } catch {
      FILES.google.ready = null;
      $("galleryStatus").textContent = say("The photos could not load: close and open this list to try again.", "Le foto non si sono caricate: chiudi e riapri l'elenco per riprovare.");
    }
  });

  function drawGallery() {
    const words = $("gallerySearch").value.trim().toLowerCase(), media = $("galleryMedia").value, where = $("galleryPlace").value;
    const list = (FILES.google.records || []).filter((r) => (media === "all" || (r.submissionType === KINDS.video.type) === (media === "video"))
      && (where === "all" || placed(r) === (where === "mapped"))
      && `${r.title || ""} ${r.placeLabel || ""}`.toLowerCase().includes(words));
    const found = `${say("Found:", "Trovate:")} ${list.length}.`;
    $("galleryStatus").textContent = found;
    $("galleryMore").hidden = list.length <= shown;
    $("galleryGrid").replaceChildren(...list.slice(0, shown).map((r) => {
      const item = make("div"), link = outside(r.thumbnailUrl, ""), image = make("img", "", "", { src: r.thumbnailUrl, alt: r.title || "", loading: "lazy", decoding: "async" });
      image.addEventListener("error", () => {
        link.remove();
        $("galleryStatus").textContent = `${found} ${say("Google no longer gives some of the previews.", "Google non dà più alcune anteprime.")}`;
      });
      link.append(image);
      item.append(link, make("p", "", `${r.placeLabel || r.title}${r.duration ? `, ${r.duration}` : ""}`));
      if (placed(r)) {
        const show = make("button", "link", say("On the map", "Sulla mappa"));
        show.type = "button";
        show.addEventListener("click", () => {
          $(KINDS[r.submissionType === KINDS.video.type ? "video" : "google"].box).checked = true;
          drawPoints();
          map.setView(place(r), 18);
          choose(L.latLng(place(r)));
          $("map").scrollIntoView({ block: "center" });
        });
        item.append(show, " ");
      }
      item.append(outside(r.placeUrl || googlePlace(r), "Google Maps"));
      return item;
    }));
  }

  for (const id of ["gallerySearch", "galleryMedia", "galleryPlace"]) $(id).addEventListener("input", () => { shown = 48; drawGallery(); });
  $("galleryMore").addEventListener("click", () => { shown += 48; drawGallery(); });

  // --- controls ------------------------------------------------------------

  for (const id of ["showL14", "showL17", "gridOpacity"]) $(id).addEventListener("input", schedule);
  for (const kind of Object.keys(KINDS)) $(KINDS[kind].box).addEventListener("change", () => refresh(kind));
  $("basemap").addEventListener("change", () => {
    map.removeLayer(basemaps[basemap]);
    basemap = $("basemap").value;
    basemaps[basemap].addTo(map);
    remember("s2-map-paper", basemap);
  });
  $("fitPoints").addEventListener("click", () => {
    const all = Object.keys(KINDS).flatMap(inView).map(place);
    if (all.length) map.fitBounds(L.latLngBounds(all), { padding: [42, 42], maxZoom: 18 });
  });
  $("goHome").addEventListener("click", () => map.setView([HOME.lat, HOME.lng], HOME.zoom));
  $("locate").addEventListener("click", () => {
    $("mapStatus").textContent = say("Looking for your position…", "Cerco la tua posizione…");
    map.locate({ setView: true, maxZoom: 18, enableHighAccuracy: true });
  });
  $("copyView").addEventListener("click", async () => {
    const url = new URL(location.href), button = $("copyView");
    url.search = new URLSearchParams({ lat: selected.lat.toFixed(6), lng: selected.lng.toFixed(6), z: map.getZoom() });
    try {
      await navigator.clipboard.writeText(url.href);
      button.textContent = say("Link copied", "Link copiato");
    } catch {
      prompt(say("Copy this link", "Copia questo link"), url.href);
    }
    setTimeout(() => { button.textContent = say("Copy the link to this point", "Copia il link a questo punto"); }, 1800);
  });

  map.on("click", (event) => choose(event.latlng));
  map.on("moveend resize", () => {
    const middle = map.getCenter();
    remember("s2-map-view", { lat: middle.lat, lng: normalized(middle.lng), zoom: map.getZoom() });
    schedule();
  });
  map.on("zoomend", drawPoints);
  map.on("locationfound", (event) => {
    here.clearLayers();
    L.circle(event.latlng, { radius: Math.min(event.accuracy, 250), color: "#18235f", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(here);
    L.circleMarker(event.latlng, { radius: 6, color: "#fffefa", weight: 2, fillColor: "#8c1d16", fillOpacity: 1, interactive: false }).addTo(here);
    choose(event.latlng);
  });
  map.on("locationerror", () => { $("mapStatus").textContent = say("Your position is not available.", "La tua posizione non è disponibile."); });

  // --- small tools -----------------------------------------------------------

  function placed(r) {
    return [r.latitude, r.longitude].every((x) => x !== null && x !== undefined && x !== "" && Number.isFinite(Number(x)));
  }
  function place(r) { return [Number(r.latitude), Number(r.longitude)]; }
  function centre(group) { return [0, 1].map((k) => group.reduce((sum, r) => sum + place(r)[k], 0) / group.length); }
  function make(tag, className = "", text = "", more = {}) { return Object.assign(document.createElement(tag), { className, textContent: text }, more); }
  function outside(href, text) { return make("a", "", text, { href, target: "_blank", rel: "noopener noreferrer" }); }
  function googlePlace(r) {
    const url = new URL("https://www.google.com/maps/search/?api=1");
    url.searchParams.set("query", r.placeLabel || "Google Maps photo");
    if (r.placeId) url.searchParams.set("query_place_id", r.placeId);
    return url.href;
  }
  function remembered(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
  function remember(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* the map works without it */ } }
  function bounded(value, min, max, fallback) {
    return value !== null && value !== "" && Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;
  }
  function normalized(lng) { return ((lng + 180) % 360 + 360) % 360 - 180; }
  function unwrap(border) {
    const reference = map.getCenter().lng;
    return border.map(({ lat, lng }) => ({ lat, lng: lng - 360 * Math.round((lng - reference) / 360) }));
  }
})();
