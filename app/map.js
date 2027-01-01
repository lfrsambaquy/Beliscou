// Leaflet with OpenStreetMap, free and without a key. Where tiles are blocked, a map of the state drawn from `geo` instead.
const COLOR = {pond: "#e8502f", rio: "#2b83a0", mar: "#0b5f57", other: "#6b5b95", own: "#b07a00"};
const RS = [-29.9, -53.3];

/** Towns, borders and lagoons. Everything that is not land shows the background, which is water. */
function drawState(L, m, geo, towns) {
  const flip = rings => rings.map(r => r.map(([x, y]) => [y, x])), still = {interactive: false, renderer: L.canvas({padding: .5})};
  const area = (list, fillColor) => L.polygon(list.map(flip), {...still, stroke: false, fillColor, fillOpacity: 1}).addTo(m);
  area(geo.near, "#e4dfcd"); area(geo.state, "#fbf7ea"); area(geo.lake, "#a9d3cd");
  L.polyline(flip(geo.borders), {...still, color: "#dccfae", weight: 1}).addTo(m);
  m.getContainer().style.background = "#a9d3cd";
  m.attributionControl.addAttribution(geo.credit);
  const names = L.layerGroup().addTo(m);
  const label = () => {
    names.clearLayers();
    const z = m.getZoom(), used = [];
    for (const t of towns) {
      const p = m.latLngToLayerPoint([t.lat, t.lng]);
      if (z < 11 && used.some(q => Math.abs(q.x - p.x) < 92 && Math.abs(q.y - p.y) < 20)) continue;   // the first towns of the list win
      used.push(p);
      L.tooltip({permanent: true, direction: "bottom", className: "town", offset: [0, 4], interactive: false}).setLatLng([t.lat, t.lng]).setContent(t.town).addTo(names);
    }
  };
  m.on("zoomend", label); label();
}

export function openMap(id, onTap, onOpen, geo, towns) {
  const L = window.L, m = L.map(id, geo ? {maxZoom: 11, minZoom: 5} : {}).setView(RS, 6);
  if (geo) drawState(L, m, geo, towns);
  else L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
  const pins = L.layerGroup().addTo(m), me = L.layerGroup().addTo(m);
  m.on("click", e => onTap(e.latlng.lat, e.latlng.lng));

  function popup(place) {
    const d = document.createElement("div"), b = document.createElement("b"), more = document.createElement("button");
    d.className = "info";
    b.textContent = place.name;
    more.textContent = "Ver detalhes";
    more.onclick = () => { m.closePopup(); onOpen(place); };
    d.append(b, place.town || place.sub || "", more);
    return d;
  }
  return {
    /** `zones`: points with 1,500 m closed around them. */
    draw({pos, radius, places, zones = []}) {
      pins.clearLayers(); me.clearLayers();
      for (const p of places) if (p.line) L.polyline(p.line, {color: COLOR.rio, weight: 3, opacity: .75, interactive: false}).addTo(pins);
      for (const z of zones) L.circle([z.lat, z.lng], {radius: 1500, color: "#b3261e", weight: 2, fillOpacity: .15, interactive: false}).addTo(pins);
      for (const p of places)
        L.circleMarker([p.lat, p.lng], {radius: 9, color: "#fff", weight: 2, fillColor: COLOR[p.type], fillOpacity: 1}).on("click", e => {
          L.DomEvent.stopPropagation(e);
          if (m.getSize().y < 200) onOpen(p);   // no room for a popup on the small map
          else L.popup({autoPanPaddingTopLeft: [50, 64], autoPanPaddingBottomRight: [10, 10]}).setLatLng([p.lat, p.lng]).setContent(popup(p)).openOn(m);
        }).addTo(pins);
      if (!pos) return;
      L.circle([pos.lat, pos.lng], {radius: radius * 1000, color: "#0b5f57", weight: 2, fillOpacity: .04, interactive: false}).addTo(me);
      L.circleMarker([pos.lat, pos.lng], {radius: 7, color: "#fff", weight: 3, fillColor: "#0a2f2b", fillOpacity: 1, interactive: false}).addTo(me);
    },
    fit({pos, radius}) { m.invalidateSize(); m.fitBounds(L.latLng(pos.lat, pos.lng).toBounds(radius * 2000)); },
    resize() { m.invalidateSize(); }
  };
}
