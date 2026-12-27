(() => {
  "use strict";

  // Without Leaflet there is no map, and the page says so
  if (!window.L) {
    document.querySelectorAll(".map-first, #mapStatus").forEach((line) => {
      line.textContent = "The map could not load. Reload to try again.";
    });
    return;
  }

  const DEFAULT_VIEW = { lat: 41.9028, lng: 12.4964, zoom: 17 };
  // Raise this when the views already saved in the visitors' browsers should no longer count
  const VIEW_VERSION = 2;
  const DISPLAY_LEVELS = {
    14: { minZoom: 12, color: "#ffd166", pane: "s2L14Pane", weight: 2.8, edge: true },
    17: { minZoom: 16, color: "#45f08b", pane: "s2L17Pane", weight: 1.45, edge: false }
  };
  // From this zoom every position has its own mark. Farther away the points of one S2 cell share a mark: the level of
  // the cell is the zoom itself, which makes cells of about 80 pixels at any distance
  const PLACE_ZOOM = 15;
  const POINT_TYPES = {
    "Wayspot Submission": {
      kind: "wayspot", color: "#56f0a3", dataset: "wayfarer", control: "showWayspots",
      name: ["wayspot", "wayspots"], about: "Places accepted on Wayfarer"
    },
    "Photo Submission": {
      kind: "photo", color: "#ff8066", dataset: "wayfarer", control: "showPhotoSubmissions",
      name: ["photo submission", "photo submissions"], about: "Photos accepted on Wayfarer"
    },
    "Street View 360": {
      kind: "streetview", color: "#1a73e8", dataset: "streetView", control: "showStreetView",
      name: ["panorama", "panoramas"], about: "Public spherical photos"
    },
    "Google Maps Photo": {
      kind: "google", color: "#ffd35c", dataset: "googleMedia", control: "showGooglePhotos",
      name: ["photo", "photos"], about: "Public photos"
    },
    "Google Maps Video": {
      kind: "google-video", color: "#ff668f", dataset: "googleMedia", control: "showGoogleVideos",
      name: ["video", "videos"], about: "Public videos"
    }
  };
  const DATASETS = {
    wayfarer: { url: "data/wayfarer-poi.json", keep: () => true },
    streetView: { url: "data/streetview-360.json", keep: (record) => record.publishStatus === "PUBLISHED" },
    googleMedia: { url: "data/google-photos.json", keep: (record) => record.reviewStatus === "keep" && record.photoId }
  };
  const GALLERY_PAGE = 48;
  const MAX_LATITUDE = L.Projection.SphericalMercator.MAX_LATITUDE;
  // Grid and points are ready for a third of a window beyond every side, to be there while the map is dragged
  const MARGIN = 0.35;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const viewParams = new URLSearchParams(window.location.search);
  const controls = collectControls();
  const start = openingView();

  const map = L.map("map", {
    zoomControl: false,
    attributionControl: true,
    preferCanvas: true,
    minZoom: 3,
    maxZoom: 20,
    zoomAnimation: !still,
    fadeAnimation: !still,
    markerZoomAnimation: !still,
    worldCopyJump: true
  }).setView([start.lat, start.lng], start.zoom);

  // Level 14 lies above level 17: its borders are borders of level 17 too, and there they would disappear
  ["s2L17Pane", "s2L14Pane", "s2SelectionPane", "poiPane"].forEach((name, index) => {
    map.createPane(name).style.zIndex = String(440 + index * 10);
  });

  const basemaps = {
    street: L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 20,
      maxNativeZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }),
    satellite: L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 20,
      maxNativeZoom: 19,
      attribution: "Tiles &copy; Esri, Vantor, Earthstar Geographics, and the GIS User Community"
    })
  };
  const gridLayers = { 14: gridLayer(14), 17: gridLayer(17) };
  const selectionRenderer = L.canvas({ pane: "s2SelectionPane", padding: MARGIN });
  const selectionLayer = L.layerGroup().addTo(map);
  const locationLayer = L.layerGroup().addTo(map);
  const poiLayer = L.layerGroup().addTo(map);
  const state = {
    basemap: readStoredBasemap(),
    show: { 14: true, 17: true },
    renderFrame: 0,
    selected: null,
    cellStatus: "",
    notice: "",
    noticeTimer: 0,
    dragged: false,
    popupWhole: false,
    poi: {
      show: true,
      types: Object.fromEntries(Object.keys(POINT_TYPES).map((type) => [type, type === "Street View 360"])),
      datasets: Object.fromEntries(Object.keys(DATASETS).map((name) => [name, { status: "idle", records: [], allRecords: [] }])),
      markers: new Map()
    },
    gallery: { limit: GALLERY_PAGE, search: "", mediaType: "all", location: "all", previews: null, open: null, opener: null }
  };

  basemaps[state.basemap].addTo(map);
  L.control.scale({ imperial: false, position: "bottomleft", maxWidth: 120 }).addTo(map);
  markBasemapChoice();
  setGridOpacity();
  bindControls();
  bindMapEvents();
  selectPoint(map.getCenter(), false);
  scheduleRender();
  loadDataset("streetView");
  // A place opened from a link is remembered too, even if the map is never moved
  if (start.linked) persistView();

  function collectControls() {
    const ids = [
      "basemapButton", "cellsButton", "poiButton", "locateButton", "homeButton", "zoomInButton", "zoomOutButton",
      "basemapPanel", "cellsPanel", "poiPanel", "showL14", "showL17", "gridOpacity", "opacityValue",
      "showPoi", "showWayspots", "showPhotoSubmissions", "showStreetView", "showGooglePhotos", "showGoogleVideos",
      "browseGooglePhotosButton", "fitPoiButton",
      "googlePhotoSheet", "closeGooglePhotos", "googleGallerySummary", "googleGalleryTotal", "googleGalleryMapped",
      "googlePhotoSearch", "googleMediaTypeFilter", "googlePhotoLocationFilter", "googleGalleryViewer",
      "googlePhotoGrid", "googlePhotoLoadMore",
      "selectionSheet", "closeSelection", "selectedCoordinate", "selectedL17", "selectedL14", "sizeL17", "sizeL14",
      "tokenL17", "tokenL14", "insideL17", "insideL14", "copyView",
      "mapStatus", "l14Count", "l17Count", "poiCount", "infoButton", "infoSheet", "closeInfo"
    ];
    return {
      ...Object.fromEntries(ids.map((id) => [id, document.getElementById(id)])),
      intro: document.querySelector(".map-intro"),
      toolRail: document.querySelector(".tool-rail"),
      basemapChoices: Array.from(document.querySelectorAll("[data-basemap]"))
    };
  }

  function bindControls() {
    controls.basemapButton.addEventListener("click", () => togglePanel("basemap"));
    controls.cellsButton.addEventListener("click", () => togglePanel("cells"));
    controls.poiButton.addEventListener("click", () => togglePanel("poi"));
    controls.basemapChoices.forEach((button) => {
      button.addEventListener("click", () => setBasemap(button.dataset.basemap));
    });
    [14, 17].forEach((level) => {
      const box = controls[`showL${level}`];
      box.addEventListener("change", () => {
        state.show[level] = box.checked;
        scheduleRender();
      });
    });
    controls.gridOpacity.addEventListener("input", setGridOpacity);
    controls.showPoi.addEventListener("change", () => {
      state.poi.show = controls.showPoi.checked;
      renderPoints();
    });
    Object.entries(POINT_TYPES).forEach(([type, { control, dataset }]) => {
      controls[control].addEventListener("change", () => {
        state.poi.types[type] = controls[control].checked;
        if (controls[control].checked) loadDataset(dataset);
        renderPoints();
      });
    });
    controls.browseGooglePhotosButton.addEventListener("click", openGallery);
    controls.closeGooglePhotos.addEventListener("click", closeGallery);
    controls.googlePhotoSearch.addEventListener("input", () => {
      state.gallery.search = controls.googlePhotoSearch.value.trim().toLocaleLowerCase();
      renderGallery(true);
    });
    controls.googleMediaTypeFilter.addEventListener("change", () => {
      state.gallery.mediaType = controls.googleMediaTypeFilter.value;
      renderGallery(true);
    });
    controls.googlePhotoLocationFilter.addEventListener("change", () => {
      state.gallery.location = controls.googlePhotoLocationFilter.value;
      renderGallery(true);
    });
    controls.googlePhotoLoadMore.addEventListener("click", () => {
      state.gallery.limit += GALLERY_PAGE;
      renderGallery();
    });
    controls.fitPoiButton.addEventListener("click", fitVisiblePoints);
    controls.locateButton.addEventListener("click", () => {
      notify("Requesting your location", 60000);
      map.locate({ setView: true, maxZoom: 18, enableHighAccuracy: true });
    });
    controls.homeButton.addEventListener("click", () => map.setView([DEFAULT_VIEW.lat, DEFAULT_VIEW.lng], DEFAULT_VIEW.zoom));
    controls.zoomInButton.addEventListener("click", () => map.zoomIn());
    controls.zoomOutButton.addEventListener("click", () => map.zoomOut());
    controls.closeSelection.addEventListener("click", () => {
      controls.selectionSheet.hidden = true;
      selectionLayer.clearLayers();
    });
    controls.copyView.addEventListener("click", copyViewLink);
    controls.infoButton.addEventListener("click", () => {
      dismissIntro();
      closePanels();
      closeGallery();
      controls.infoSheet.hidden = false;
    });
    controls.closeInfo.addEventListener("click", () => {
      controls.infoSheet.hidden = true;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || (event.target === controls.googlePhotoSearch && event.target.value)) return;
      if (controls.googlePhotoSheet.classList.contains("has-viewer")) showInGallery(null);
      else if (!controls.googlePhotoSheet.hidden) closeGallery();
      else {
        closePanels();
        controls.infoSheet.hidden = true;
      }
    });
  }

  function bindMapEvents() {
    map.on("click", (event) => {
      dismissIntro();
      closeGallery();
      selectPoint(event.latlng, true);
      uncoverCell();
    });
    map.on("movestart popupopen", dismissIntro);
    map.on("popupopen", ({ popup }) => {
      selectPoint(popup.getLatLng(), false);
      closePanels();
      makeRoom();
      showWholePopup();
    });
    // A pop-up stays whole when the scale or the window change, unless it was dragged out of the way
    map.on("dragstart", () => {
      state.dragged = true;
    });
    map.on("moveend", () => {
      if (state.dragged) state.popupWhole = popupShift().every((distance) => Math.abs(distance) < 1);
      state.dragged = false;
    });
    map.on("resize zoomend", () => {
      if (!state.popupWhole || !openPopup()) return;
      if (controls.infoSheet.hidden) makeRoom();
      showWholePopup();
    });
    map.on("moveend resize", () => {
      persistView();
      scheduleRender();
    });
    map.on("locationfound", (event) => {
      locationLayer.clearLayers();
      L.circle(event.latlng, {
        radius: Math.min(event.accuracy, 250),
        color: "#88bfff",
        fillColor: "#2979ff",
        fillOpacity: 0.14,
        weight: 1
      }).addTo(locationLayer);
      L.marker(event.latlng, {
        icon: L.divIcon({ className: "", html: '<span class="location-marker"></span>', iconSize: [22, 22], iconAnchor: [11, 11] })
      }).addTo(locationLayer);
      dismissIntro();
      selectPoint(event.latlng, true);
      // The map may still be on its way there
      window.setTimeout(uncoverCell, 400);
      notify(`Position found within ${Math.round(event.accuracy)} m`);
    });
    map.on("locationerror", () => notify("Location unavailable - choose a point on the map"));
    Object.values(basemaps).forEach((layer) => {
      layer.on("tileerror", () => notify("A map tile could not load - cell geometry is still available"));
    });
  }

  function togglePanel(name) {
    const panel = controls[`${name}Panel`];
    const open = panel.hidden;
    dismissIntro();
    closePanels();
    closeGallery();
    makeRoom();
    panel.hidden = !open;
    controls[`${name}Button`].setAttribute("aria-expanded", String(open));
  }

  // For a panel or a pop-up. The sheet with the cells stays open beside them only in a wide window
  function makeRoom() {
    controls.infoSheet.hidden = true;
    if (map.getSize().x < 1000) controls.selectionSheet.hidden = true;
  }

  function closePanels() {
    ["basemap", "cells", "poi"].forEach((name) => {
      controls[`${name}Panel`].hidden = true;
      controls[`${name}Button`].setAttribute("aria-expanded", "false");
    });
  }

  function setBasemap(name) {
    if (basemaps[name] && name !== state.basemap) {
      map.removeLayer(basemaps[state.basemap]);
      state.basemap = name;
      basemaps[name].addTo(map);
      try {
        localStorage.setItem("s2-map-basemap", name);
      } catch {
        // The selected map still works when storage is disabled.
      }
      markBasemapChoice();
    }
    closePanels();
  }

  function markBasemapChoice() {
    controls.basemapChoices.forEach((button) => {
      const selected = button.dataset.basemap === state.basemap;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  // The amber lines have a thin dark edge, to be seen on light streets too
  function gridLayer(level) {
    const { pane, color, weight, edge } = DISPLAY_LEVELS[level];
    const style = { pane, renderer: L.canvas({ pane, padding: MARGIN }), smoothFactor: 0, interactive: false };
    const layers = [L.polyline([], { ...style, color, weight, share: 1 })];
    if (edge) layers.unshift(L.polyline([], { ...style, color: "#07100f", weight: weight * 2, share: 0.4 }));
    return layers.map((layer) => layer.addTo(map));
  }

  function setGridOpacity() {
    const opacity = Number(controls.gridOpacity.value) / 100;
    controls.opacityValue.value = `${controls.gridOpacity.value}%`;
    Object.values(gridLayers).flat().forEach((layer) => layer.setStyle({ opacity: opacity * layer.options.share }));
  }

  function scheduleRender() {
    window.cancelAnimationFrame(state.renderFrame);
    state.renderFrame = window.requestAnimationFrame(() => {
      renderGrid();
      renderPoints();
    });
  }

  function renderGrid() {
    const zoom = map.getZoom();
    const size = map.getSize();
    const counts = { 14: 0, 17: 0 };
    const drawn = (level) => state.show[level] && zoom >= DISPLAY_LEVELS[level].minZoom;

    [14, 17].forEach((level) => {
      if (!drawn(level)) {
        gridLayers[level].forEach((layer) => layer.setLatLngs([]));
        return;
      }
      // Every eighth line of level 17 is a border of level 14 and is drawn there
      const lines = S2Grid.gridLines(windowPoints(MARGIN), level, level === 17 && drawn(14) ? 8 : 0)
        .map((line) => unwrapPoints(line, map.getCenter().lng));
      gridLayers[level].forEach((layer) => layer.setLatLngs(lines));
      counts[level] = S2Grid.countCells(windowPoints(0), level, (position) => (
        map.latLngToContainerPoint(unwrapPoints([position], map.getCenter().lng)[0])
      ), size.x, size.y);
    });

    controls.l14Count.textContent = String(counts[14]);
    controls.l17Count.textContent = String(counts[17]);
    state.cellStatus = statusMessage(zoom, counts);
    updateMapStatus();
  }

  // Positions spread over the window, with a margin on every side: they tell which part of the grid is in view
  function windowPoints(margin) {
    const bounds = map.getBounds().pad(margin);
    const steps = 8;
    const points = [];
    for (let row = 0; row <= steps; row += 1) {
      for (let column = 0; column <= steps; column += 1) {
        points.push({
          lat: Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, bounds.getSouth() + (bounds.getNorth() - bounds.getSouth()) * row / steps)),
          lng: bounds.getWest() + (bounds.getEast() - bounds.getWest()) * column / steps
        });
      }
    }
    return points;
  }

  function statusMessage(zoom, counts) {
    if (!state.show[14] && !state.show[17]) return "Both cell layers are hidden";
    if (zoom < DISPLAY_LEVELS[14].minZoom) return "Zoom in to see the cells";
    if (zoom < DISPLAY_LEVELS[17].minZoom) return `${counts[14]} L14 cells. Zoom in to see L17`;
    return `${counts[14]} L14 and ${counts[17]} L17 cells in view`;
  }

  async function loadDataset(name) {
    const dataset = state.poi.datasets[name];
    if (dataset.status === "loading" || dataset.status === "loaded") return dataset.ready;
    dataset.status = "loading";
    dataset.ready = readDataset(name).then((records) => {
      dataset.allRecords = records;
      dataset.records = records.filter((record) => record.position);
      dataset.status = "loaded";
    }).catch(() => {
      dataset.status = "error";
      Object.entries(POINT_TYPES).filter(([, info]) => info.dataset === name).forEach(([type, info]) => {
        state.poi.types[type] = false;
        controls[info.control].checked = false;
      });
    }).then(() => {
      describeLayers();
      renderPoints();
    });
    describeLayers();
    return dataset.ready;
  }

  // The browser asks whether the file has changed and downloads it again only in that case
  async function readDataset(name) {
    const response = await fetch(DATASETS[name].url, { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { records } = await response.json();
    return records.filter((record) => {
      const info = POINT_TYPES[record.submissionType || record.panoramaType];
      return info && info.dataset === name && DATASETS[name].keep(record);
    }).map((record) => {
      const point = { ...record, submissionType: record.submissionType || record.panoramaType };
      if (hasValidCoordinates(record)) {
        point.position = L.latLng(Number(record.latitude), Number(record.longitude));
        point.cell = S2Grid.Cell.fromLatLng(point.position, S2Grid.MAX_LEVEL);
      }
      return point;
    });
  }

  function describeLayers() {
    Object.entries(POINT_TYPES).forEach(([type, { control, dataset, about }]) => {
      const { status, allRecords, records } = state.poi.datasets[dataset];
      const all = allRecords.filter((record) => record.submissionType === type).length;
      const mapped = records.filter((record) => record.submissionType === type).length;
      const text = {
        idle: "tick to load",
        loading: "loading",
        error: "could not load, turn on to try again",
        loaded: `${mapped.toLocaleString("en")}${all > mapped ? `, and ${(all - mapped).toLocaleString("en")} in the gallery only` : ""}`
      }[status];
      controls[control].closest("label").querySelector("small").textContent = `${about} - ${text}`;
    });
  }

  function hasValidCoordinates(record) {
    if (record.latitude === null || record.latitude === undefined || record.latitude === ""
      || record.longitude === null || record.longitude === undefined || record.longitude === "") return false;
    return Number.isFinite(Number(record.latitude)) && Number.isFinite(Number(record.longitude));
  }

  function visiblePoints() {
    if (!state.poi.show) return [];
    return Object.values(state.poi.datasets).flatMap((dataset) => dataset.records)
      .filter((record) => state.poi.types[record.submissionType]);
  }

  // Only the marks in view are on the map, and those already there stay where they are: with 3,631 points a phone
  // could not redo them all at every zoom
  function renderPoints() {
    const records = visiblePoints();
    const view = map.getBounds().pad(MARGIN);
    // A pop-up can be as long as the window and closes with its mark, which stays until all of it is out of sight
    const open = [...state.poi.markers.values()].find((marker) => marker.isPopupOpen())?.getLatLng();
    if (open && map.getBounds().pad(1).contains(open)) view.extend(open);
    const wanted = new Set();
    groupPoints(records, view).forEach((group) => {
      if (!view.contains(group.center)) return;
      const key = `${group.key} ${group.counts.join(" ")}`;
      wanted.add(key);
      if (!state.poi.markers.has(key)) state.poi.markers.set(key, pointMarker(group).addTo(poiLayer));
    });
    state.poi.markers.forEach((marker, key) => {
      if (wanted.has(key)) return;
      poiLayer.removeLayer(marker);
      state.poi.markers.delete(key);
    });
    controls.poiCount.textContent = String(records.length);
    controls.fitPoiButton.disabled = records.length === 0;
    if (!controls.selectionSheet.hidden) describeSelection();
    updateMapStatus();
  }

  function groupPoints(records, view) {
    const zoom = map.getZoom();
    const near = zoom >= PLACE_ZOOM;
    const groups = new Map();
    records.forEach((record) => {
      if (near && !view.contains(record.position)) return;
      const cell = near ? null : record.cell.parent(zoom);
      const key = near ? positionKey(record) : cell.key();
      if (!groups.has(key)) groups.set(key, { key, cell, records: [] });
      groups.get(key).records.push(record);
    });
    groups.forEach((group) => {
      const { cell, records: points } = group;
      const mean = (axis) => points.reduce((sum, record) => sum + record.position[axis], 0) / points.length;
      const center = { lat: mean("lat"), lng: mean("lng") };
      group.onePlace = points.every((record) => positionKey(record) === positionKey(points[0]));
      group.counts = Object.keys(POINT_TYPES).map((type) => points.filter((record) => record.submissionType === type).length);
      // In the middle of its points, but not so close to a side of the cell that it covers the mark of the next one
      group.center = L.latLng(cell && !group.onePlace ? cell.within(center, 0.23) : center);
    });
    return groups;
  }

  function positionKey({ position }) {
    return `${position.lat.toFixed(7)},${position.lng.toFixed(7)}`;
  }

  function pointMarker(group) {
    const { records, center, onePlace } = group;
    const marker = L.marker(center, {
      pane: "poiPane",
      title: [onePlace ? records[0].title : "", records.length > 1 ? countNames(records).join(", ") : ""].filter(Boolean).join(" - "),
      keyboard: true,
      icon: pointIcon(group)
    });
    if (onePlace) {
      marker.bindPopup(() => buildPopup(records), {
        className: "poi-leaflet-popup",
        maxWidth: 330,
        minWidth: 220,
        autoPan: false
      });
    } else {
      marker.on("click keypress", ({ type, originalEvent }) => {
        if (type === "keypress" && originalEvent.key !== "Enter") return;
        const bounds = L.latLngBounds(records.map((record) => record.position));
        const zoom = Math.max(map.getZoom() + 1, map.getBoundsZoom(bounds, false, L.point(96, 96)));
        map.setView(bounds.getCenter(), Math.min(zoom, 17));
      });
    }
    return marker;
  }

  function countNames(records) {
    return Object.entries(POINT_TYPES).map(([type, { name }]) => {
      const count = records.filter((record) => record.submissionType === type).length;
      return count ? `${count.toLocaleString("en")} ${name[count === 1 ? 0 : 1]}` : "";
    }).filter(Boolean);
  }

  function pointIcon({ records, counts }) {
    const kinds = Object.values(POINT_TYPES).map((info, index) => ({ ...info, count: counts[index] })).filter(({ count }) => count);
    const cluster = records.length > 1;
    const kind = kinds.length > 1 ? "mixed" : kinds[0].kind;
    const size = cluster ? 24 + 4 * String(records.length).length : kind === "streetview" ? 14 : 19;
    let style = "";
    if (kind === "mixed") {
      // A ring with the share of each kind of point
      let end = 0;
      const shares = kinds.map(({ color, count }) => `${color} ${end}% ${end += count / records.length * 100}%`);
      style = ` style="background:conic-gradient(${shares.join(",")})"`;
    }
    const count = cluster ? `<b>${records.length}</b>` : "";
    return L.divIcon({
      className: "poi-marker-icon",
      html: `<span class="poi-marker poi-marker--${kind}${cluster ? " is-cluster" : ""}"${style} aria-hidden="true">${count}</span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2 - 2]
    });
  }

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function outsideLink(className, text, href) {
    const link = element("a", className, text);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  // All the points of one position: a wayspot and its photo submissions often share it
  function buildPopup(records) {
    const popup = element("article", "poi-popup");
    const ofType = (...types) => types.flatMap((type) => records.filter((record) => record.submissionType === type));
    const panoramas = ofType("Street View 360");
    const media = ofType("Google Maps Photo", "Google Maps Video");
    ofType("Wayspot Submission", "Photo Submission").forEach((record) => popup.append(...contributionEntry(record)));
    if (panoramas.length) popup.append(...streetViewEntry(panoramas));
    if (media.length) popup.append(...googleMediaEntry(media));

    const l17 = records[0].cell.parent(17);
    popup.append(element("p", "poi-popup__cells", `L17 ${l17.token()} | L14 ${l17.parent(14).token()}`));
    return popup;
  }

  function openPopup() {
    return map.getPane("popupPane").lastElementChild;
  }

  // Leaflet makes room for a pop-up only when it opens, and does not know the tools and the sheet with the cells. Here
  // the map moves as little as needed also when a text is opened, the scale changes or the telephone is turned
  function showWholePopup() {
    state.popupWhole = true;
    const distances = popupShift();
    if (distances.some(Boolean)) map.panBy(distances, still ? { animate: false } : {});
  }

  function popupShift() {
    const popup = openPopup()?.getBoundingClientRect();
    if (!popup) return [0, 0];
    const view = map.getContainer().getBoundingClientRect();
    const sheet = controls.selectionSheet.getBoundingClientRect();
    const shift = (start, end, from, to) => Math.min(start - from, Math.max(0, end - to));
    const y = shift(popup.top, popup.bottom, view.top + 14, view.bottom - 34);
    const left = !controls.selectionSheet.hidden && popup.bottom - y > sheet.top - 10 ? sheet.right + 10 : view.left + 12;
    return [shift(popup.left, popup.right, left, controls.toolRail.getBoundingClientRect().left - 10), y];
  }

  function contributionEntry(record) {
    const parts = [
      element("p", "poi-popup__type", record.submissionType),
      element("h3", "", record.title || "Untitled contribution"),
      element("p", "poi-popup__meta", [record.submissionDate, record.locality].filter(Boolean).join(" - "))
    ];

    const photo = record.submissionType === "Photo Submission";
    const images = (photo
      ? [[record.submittedPhotoUrl, "Submitted photo"]]
      : [[record.mainSubmissionPhotoUrl, "Primary nomination photo"], [record.supportingPhotoUrl, "Supporting photo"]]
    ).filter(([url]) => url);
    if (images.length) {
      const row = element("div", `poi-popup__images${images.length === 1 ? " is-single" : ""}`);
      images.forEach(([url, label]) => {
        const image = element("img");
        image.alt = label;
        image.decoding = "async";
        image.addEventListener("error", () => image.remove());
        image.src = url;
        row.append(image);
      });
      parts.push(row);
    }

    if (record.address) parts.push(element("p", "poi-popup__address", record.address));
    const words = [record.description, record.supportingInformation].filter(Boolean);
    if (words.length) {
      const details = element("details", "poi-popup__details");
      details.append(element("summary", "", "Submission details"), ...words.map((text) => element("p", "", text)));
      details.addEventListener("toggle", showWholePopup);
      parts.push(details);
    }
    // For the author, who tries new data on the computer before publishing them
    const waiting = (photo ? ["submitted"] : ["primary", "support"]).some((role) => !["keep", "exclude"].includes(record.imageReview?.[role]));
    if (waiting && ["localhost", "127.0.0.1"].includes(window.location.hostname)) parts.push(element("p", "poi-popup__review", "Privacy review pending - local preview only"));
    return parts;
  }

  function googleMediaEntry(records) {
    const [first] = records;
    const browse = element("button", "panel-action secondary-action", "Browse the gallery");
    browse.type = "button";
    browse.addEventListener("click", () => {
      map.closePopup();
      openGallery();
    });
    return [
      element("p", "poi-popup__type", records.every((record) => isVideo(record) === isVideo(first)) ? first.submissionType : "Google Maps media"),
      element("h3", "", first.title),
      element("p", "poi-popup__meta", mediaSummary(records)),
      mediaViewer(records),
      element("p", "poi-popup__address", placeAddress(first)),
      ...(hasName(first) ? [outsideLink("google-popup-action", "Open place in Google Maps", googlePlaceUrl(first))] : []),
      browse
    ];
  }

  function streetViewEntry(records) {
    return [
      element("p", "poi-popup__type", "Street View 360"),
      element("h3", "", records.length === 1 ? "Spherical panorama" : `${records.length} spherical panoramas at this point`),
      mediaViewer(records)
    ];
  }

  // Google's own frame, the one of Share > Embed. It asks for no key, and the identifier of a picture does not expire
  // as the addresses of its previews do. Asked by identifier alone, it never falls back on a picture by somebody else
  function googleFrame(record) {
    const panorama = record.submissionType === "Street View 360";
    const id = panorama
      ? record.photoId.replace(/\./g, "=")
      : btoa(`\x08\x0a\x12${String.fromCharCode(record.photoId.length)}${record.photoId}`).replace(/\+/g, "-").replace(/\//g, "_");
    const heading = panorama ? Number(/([\d.]+)h,/.exec(record.shareLink)?.[1] || 0) : 0;
    const frame = element("iframe");
    frame.title = panorama ? `Street View panorama, ${panoramaDate(record)}` : `Google Maps photo, ${record.title}`;
    frame.allow = "fullscreen; accelerometer; gyroscope";
    frame.src = `https://www.google.com/maps/embed?pb=!4v1!6m6!1m5!1s${encodeURIComponent(id)}!2m0!3f${heading}!4f0!5f0.8`;
    return frame;
  }

  // One picture at a time, with two buttons to go through the others of the same place
  function mediaViewer(records) {
    const viewer = element("div", "media-viewer");
    const stage = element("div", `media-viewer__stage${records.every(isVideo) ? " is-text" : ""}`);
    const bar = element("div", "media-viewer__bar");
    const caption = element("span");
    const link = outsideLink("", "Open panorama", "#");
    const note = element("p", "poi-popup__meta");
    let index = 0;
    const show = (step) => {
      index = (index + step + records.length) % records.length;
      const record = records[index];
      const panorama = record.submissionType === "Street View 360";
      stage.replaceChildren(isVideo(record)
        ? element("p", "", `Video${record.duration ? ` of ${record.duration}` : ""}: it plays in Google Maps only`)
        : googleFrame(record));
      caption.textContent = [
        records.length > 1 ? `${index + 1} of ${records.length}` : "",
        panorama ? panoramaDate(record) : `${Number(record.views || 0).toLocaleString("en")} views`
      ].filter(Boolean).join(" - ");
      link.hidden = !record.shareLink;
      link.href = record.shareLink || "#";
      // The page cannot see inside the frame, and nothing in the data tells which photos Google leaves black
      note.hidden = isVideo(record) || panorama;
      note.textContent = `If it stays black, Google does not show this photo here.${hasName(record) ? " It stays on its page in Google Maps." : ""}`;
    };
    const turn = (text, label, step) => {
      const button = element("button", "", text);
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.addEventListener("click", () => show(step));
      return button;
    };
    caption.setAttribute("role", "status");
    if (records.length > 1) bar.append(turn("<", "Previous", -1), turn(">", "Next", 1));
    bar.append(caption, link);
    viewer.append(stage, bar, note);
    show(0);
    return viewer;
  }

  function isVideo(record) {
    return record.submissionType === "Google Maps Video";
  }

  function mediaSummary(records) {
    const views = records.reduce((sum, record) => sum + Number(record.views || 0), 0);
    return `${countNames(records).join(", ")} - ${views.toLocaleString("en")} views`;
  }

  function panoramaDate(record) {
    return (record.captureTime || record.uploadTime)?.slice(0, 10) || "Unknown date";
  }

  // The label of a place begins with its name, which is already in the title
  function placeAddress({ title, placeLabel }) {
    return placeLabel?.startsWith(title) ? placeLabel.slice(title.length).trim() : placeLabel || "";
  }

  // Where the export found no name Google has nothing to show: its page for that place opens empty
  function hasName({ title }) {
    return title !== "Unknown place";
  }

  function googlePlaceUrl({ placeUrl, placeLabel, placeId }) {
    if (placeUrl) return placeUrl;
    const url = new URL("https://www.google.com/maps/search/");
    url.searchParams.set("api", "1");
    url.searchParams.set("query", placeLabel || "Google Maps photo");
    if (placeId) url.searchParams.set("query_place_id", placeId);
    return url.href;
  }

  async function openGallery() {
    dismissIntro();
    closePanels();
    controls.infoSheet.hidden = true;
    controls.selectionSheet.hidden = true;
    controls.googlePhotoSheet.hidden = false;
    controls.closeGooglePhotos.focus();
    const dataset = state.poi.datasets.googleMedia;
    if (dataset.status !== "loaded") {
      controls.googleGallerySummary.textContent = "Loading";
      await loadDataset("googleMedia");
      if (dataset.status !== "loaded") {
        controls.googleGallerySummary.textContent = "Could not load. Close the gallery and open it to try again.";
        return;
      }
    }
    renderGallery(true);
    if (state.gallery.previews === null) {
      state.gallery.previews = await previewsWork(dataset.allRecords);
      if (state.gallery.previews) renderGallery();
    }
  }

  function closeGallery() {
    controls.googlePhotoSheet.hidden = true;
    showInGallery(null);
  }

  // Google lets the addresses of the previews expire some time after an export, all together: three of them tell
  // whether the cards can have a picture
  function previewsWork(records) {
    const samples = [0, 0.5, 0.9].map((share) => records[Math.floor(records.length * share)]?.thumbnailUrl).filter(Boolean);
    return Promise.any(samples.map((url) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = reject;
      image.src = url;
    }))).catch(() => false);
  }

  function galleryPlaces() {
    const { search, mediaType, location } = state.gallery;
    const places = new Map();
    state.poi.datasets.googleMedia.allRecords.forEach((record) => {
      if (mediaType !== "all" && isVideo(record) !== (mediaType === "video")) return;
      if (location !== "all" && Boolean(record.position) !== (location === "mapped")) return;
      if (!`${record.title || ""} ${record.placeLabel || ""}`.toLocaleLowerCase().includes(search)) return;
      const key = record.placeId || [record.title, record.placeLabel, record.latitude, record.longitude].join();
      if (!places.has(key)) places.set(key, []);
      places.get(key).push(record);
    });
    const views = (records) => records.reduce((sum, record) => sum + Number(record.views || 0), 0);
    return Array.from(places.values()).sort((left, right) => views(right) - views(left));
  }

  function renderGallery(fromTheTop = false) {
    const { allRecords, records, status } = state.poi.datasets.googleMedia;
    if (status !== "loaded") return;
    if (fromTheTop) {
      state.gallery.limit = GALLERY_PAGE;
      controls.googlePhotoGrid.scrollTop = 0;
    }
    const places = galleryPlaces();
    const visible = places.slice(0, state.gallery.limit);
    controls.googleGallerySummary.textContent = places.length
      ? `${places.length.toLocaleString("en")} ${places.length === 1 ? "place" : "places"}, ${countNames(places.flat()).join(", ")}. The most viewed come first.`
      : "No place with these filters.";
    controls.googleGalleryTotal.textContent = allRecords.length.toLocaleString("en");
    controls.googleGalleryMapped.textContent = records.length.toLocaleString("en");
    controls.googlePhotoGrid.replaceChildren(...visible.map(galleryCard));
    controls.googlePhotoLoadMore.hidden = visible.length >= places.length;
    controls.googlePhotoLoadMore.textContent = `Show ${Math.min(GALLERY_PAGE, places.length - visible.length)} more places`;
  }

  function galleryCard(records) {
    const [first] = records;
    const card = element("article", `google-photo-card${first === state.gallery.open ? " is-open" : ""}`);
    if (state.gallery.previews && first.thumbnailUrl) {
      const image = element("img");
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => image.remove());
      image.src = first.thumbnailUrl;
      card.append(image);
    }
    const title = element("h3");
    const open = element("button", "", first.title);
    open.type = "button";
    open.addEventListener("click", () => showInGallery(records, open));
    title.append(open);
    card.append(title, element("p", "", placeAddress(first)), element("p", "google-photo-card__meta", mediaSummary(records)), placeActions(records));
    return card;
  }

  function placeActions(records) {
    const [first] = records;
    const actions = element("div", "google-photo-card__actions");
    if (hasName(first)) actions.append(outsideLink("", "Google Maps", googlePlaceUrl(first)));
    if (first.position) {
      const show = element("button", "", "Show on map");
      show.type = "button";
      show.addEventListener("click", () => {
        closeGallery();
        state.poi.show = controls.showPoi.checked = true;
        records.forEach(({ submissionType }) => {
          state.poi.types[submissionType] = controls[POINT_TYPES[submissionType].control].checked = true;
        });
        map.setView(first.position, 18);
        renderPoints();
        selectPoint(first.position, false);
      });
      actions.append(show);
    }
    return actions;
  }

  // The photos of a place, beside the list or, on a phone, in its place
  function showInGallery(records, opener = null) {
    const { googlePhotoSheet: sheet, googleGalleryViewer: viewer } = controls;
    sheet.classList.toggle("has-viewer", Boolean(records));
    sheet.querySelector(".is-open")?.classList.remove("is-open");
    opener?.closest(".google-photo-card").classList.add("is-open");
    state.gallery.open = records && records[0];
    if (!records) {
      viewer.replaceChildren();
      state.gallery.opener?.focus();
      state.gallery.opener = null;
      return;
    }
    const [first] = records;
    const back = element("button", "panel-action secondary-action", "Back to the list");
    back.type = "button";
    back.addEventListener("click", () => showInGallery(null));
    const title = element("h3", "", first.title);
    title.tabIndex = -1;
    viewer.replaceChildren(title, element("p", "poi-popup__meta", placeAddress(first)), mediaViewer(records), placeActions(records), back);
    viewer.scrollTop = 0;
    state.gallery.opener = opener;
    title.focus();
  }

  function fitVisiblePoints() {
    const positions = visiblePoints().map((record) => record.position);
    if (!positions.length) return;
    map.fitBounds(L.latLngBounds(positions), { padding: [42, 42], maxZoom: 18 });
    closePanels();
  }

  // A message for a few seconds in place of the usual line at the bottom
  function notify(text, time = 5000) {
    window.clearTimeout(state.noticeTimer);
    state.notice = text;
    state.noticeTimer = window.setTimeout(() => {
      state.notice = "";
      updateMapStatus();
    }, time);
    updateMapStatus();
  }

  function updateMapStatus() {
    const failed = Object.values(state.poi.datasets).some((dataset) => dataset.status === "error");
    controls.mapStatus.textContent = state.notice
      || `${state.cellStatus || "Move or zoom to inspect the grid"}${failed ? " - some map points could not load" : ""}`;
  }

  function selectPoint(latlng, reveal) {
    state.selected = L.latLng(latlng.lat, normalizeLng(latlng.lng));
    const l17 = S2Grid.Cell.fromLatLng(state.selected, 17);
    selectionLayer.clearLayers();
    drawSelectedCell(l17.parent(14), DISPLAY_LEVELS[14].color, 3.8, 0.12);
    drawSelectedCell(l17, DISPLAY_LEVELS[17].color, 3, 0.34);
    if (reveal) {
      map.closePopup();
      closePanels();
      controls.infoSheet.hidden = true;
      controls.selectionSheet.hidden = false;
    }
    describeSelection();
  }

  // The sheet lies at the bottom left. A cell touched there comes out above it or beside it, by the shorter way
  function uncoverCell() {
    if (controls.selectionSheet.hidden) return;
    const place = (position) => map.latLngToContainerPoint(unwrapPoints([position], map.getCenter().lng)[0]);
    const touched = place(state.selected);
    const cell = L.bounds(S2Grid.Cell.fromLatLng(state.selected, 17).corners().map(place));
    // Of a cell that fills the window, the part around the finger
    const from = L.point(Math.max(cell.min.x, touched.x - 60), Math.max(cell.min.y, touched.y - 60));
    const to = L.point(Math.min(cell.max.x, touched.x + 60), Math.min(cell.max.y, touched.y + 60));
    const view = map.getContainer().getBoundingClientRect();
    const sheet = controls.selectionSheet.getBoundingClientRect();
    const above = sheet.top - view.top - 10;
    const beside = sheet.right - view.left + 10;
    if (to.y <= above || from.x >= beside) return;
    const ways = [];
    if (to.y - from.y <= above) ways.push([0, to.y - above]);
    if (to.x - from.x <= controls.toolRail.getBoundingClientRect().left - view.left - beside) ways.push([from.x - beside, 0]);
    ways.sort((one, other) => Math.abs(one[0] + one[1]) - Math.abs(other[0] + other[1]));
    if (ways.length) map.panBy(ways[0], { animate: !still });
  }

  function describeSelection() {
    const { lat, lng } = state.selected;
    const points = visiblePoints();
    controls.selectedCoordinate.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    [14, 17].forEach((level) => {
      const cell = S2Grid.Cell.fromLatLng(state.selected, level);
      const { sides, area } = cell.size();
      const inside = countNames(points.filter((record) => record.cell.parent(level).key() === cell.key()));
      controls[`selectedL${level}`].textContent = `Face ${cell.face}, column ${cell.ij[0]}, row ${cell.ij[1]}`;
      controls[`sizeL${level}`].textContent = `${sides.map(Math.round).join(" \u00d7 ")} m, ${level === 14 ? `${(area / 1e6).toFixed(3)} km\u00b2` : `${Math.round(area).toLocaleString("en")} m\u00b2`}`;
      controls[`tokenL${level}`].textContent = cell.token();
      controls[`insideL${level}`].textContent = inside.length ? `Inside: ${inside.join(", ")}` : "";
    });
  }

  function drawSelectedCell(cell, color, weight, fillOpacity) {
    L.polygon(unwrapPoints(cell.boundary(10), map.getCenter().lng), {
      pane: "s2SelectionPane",
      renderer: selectionRenderer,
      color,
      opacity: 1,
      weight,
      fillColor: color,
      fillOpacity,
      interactive: false
    }).addTo(selectionLayer);
  }

  async function copyViewLink() {
    const center = state.selected || map.getCenter();
    const url = new URL(window.location.href);
    url.searchParams.set("lat", center.lat.toFixed(6));
    url.searchParams.set("lng", normalizeLng(center.lng).toFixed(6));
    url.searchParams.set("z", String(map.getZoom()));
    try {
      await navigator.clipboard.writeText(url.toString());
      controls.copyView.textContent = "Link copied";
    } catch {
      window.prompt("Copy this map link", url.toString());
    }
    window.setTimeout(() => {
      controls.copyView.textContent = "Copy map link";
    }, 1600);
  }

  function persistView() {
    const center = map.getCenter();
    try {
      localStorage.setItem("s2-map-view", JSON.stringify({
        version: VIEW_VERSION,
        lat: boundedNumber(center.lat.toFixed(6), -MAX_LATITUDE, MAX_LATITUDE),
        lng: Number(normalizeLng(center.lng).toFixed(6)),
        zoom: map.getZoom()
      }));
    } catch {
      // The map remains fully usable when storage is disabled.
    }
  }

  // A link that carries a place wins. Without one the map opens where the visitor left it, the first time on the default view
  function openingView() {
    const lat = boundedNumber(viewParams.get("lat"), -MAX_LATITUDE, MAX_LATITUDE);
    const lng = boundedNumber(viewParams.get("lng"), -180, 180);
    const linked = lat !== null && lng !== null;
    const view = linked ? { lat, lng, zoom: DEFAULT_VIEW.zoom } : readStoredView() || DEFAULT_VIEW;
    return { ...view, zoom: boundedNumber(viewParams.get("z"), 3, 20) ?? view.zoom, linked };
  }

  // A view that is incomplete, out of range or saved by an earlier version of this page does not count
  function readStoredView() {
    const within = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
    try {
      const view = JSON.parse(localStorage.getItem("s2-map-view"));
      return view.version === VIEW_VERSION && within(view.lat, -MAX_LATITUDE, MAX_LATITUDE)
        && within(view.lng, -180, 180) && within(view.zoom, 3, 20) ? view : null;
    } catch {
      return null;
    }
  }

  function readStoredBasemap() {
    try {
      return localStorage.getItem("s2-map-basemap") === "satellite" ? "satellite" : "street";
    } catch {
      return "street";
    }
  }

  function dismissIntro() {
    controls.intro.classList.add("is-dismissed");
  }

  // A missing value is not zero
  function boundedNumber(value, min, max) {
    const number = value === null || value === "" ? NaN : Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : null;
  }

  function normalizeLng(lng) {
    return ((lng + 180) % 360 + 360) % 360 - 180;
  }

  function unwrapPoints(points, referenceLng) {
    return points.map((point) => {
      let lng = point.lng;
      while (lng - referenceLng > 180) lng -= 360;
      while (lng - referenceLng < -180) lng += 360;
      return { lat: point.lat, lng };
    });
  }
})();
