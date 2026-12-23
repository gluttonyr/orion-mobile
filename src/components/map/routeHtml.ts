import type { MapPoint } from './types';

export type RouteShop = MapPoint & { nom: string };

/** Texte sûr dans une balise <script> : le nom d'une boutique ne peut pas fermer la balise. */
const inline = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/**
 * Carte à lire : boutiques et, si un point client est donné, trajet tracé par la route (OSRM, données OpenStreetMap).
 * Le tracé sert à l'affichage : le prix vient toujours du serveur Orion. Sans réponse, une ligne pointillée relie les points.
 */
export function routeHtml(shops: RouteShop[], customer: MapPoint | null) {
  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.css" />
<script src="https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; width: 100%; background: #f8f4f0; }
  .maplibregl-ctrl-attrib { font-size: 10px; }
  .maplibregl-ctrl-group { border-radius: 14px !important; box-shadow: 0 4px 12px rgba(20,20,20,0.18) !important; }
  .shop { display: grid; justify-items: center; gap: 4px; pointer-events: none; }
  .shop b { max-width: 150px; overflow: hidden; border-radius: 999px; background: #fff; color: #3a0817; padding: 4px 11px; font: 700 13px/1.3 system-ui, sans-serif; text-overflow: ellipsis; white-space: nowrap; box-shadow: 0 3px 10px rgba(20,20,20,0.2); }
  .shop span { display: grid; place-items: center; width: 36px; height: 36px; border: 3px solid #fff; border-radius: 50%; background: #e8a93a; color: #3a0817; box-shadow: 0 4px 12px rgba(20,20,20,0.28); }
  .customer { pointer-events: none; }
  .customer svg { display: block; fill: #8a1538; stroke: #fff; stroke-width: 3; filter: drop-shadow(0 6px 5px rgba(58,8,23,0.3)); }
  .customer circle { fill: #fff; stroke: none; }
</style>
</head><body>
<div id="map"></div>
<script>
  var send = function (message) {
    var data = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
    else if (window.parent && window.parent !== window) window.parent.postMessage(data, '*');
  };
  var HIDDEN_LAYERS = ['highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us', 'road_one_way_arrow', 'road_one_way_arrow_opposite'];
  var SHOP = '<b></b><span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.4-4.4A2 2 0 0 1 7.8 2h8.4a2 2 0 0 1 1.4.6L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7"/></svg></span>';
  var PIN = '<svg width="38" height="48" viewBox="0 0 46 58"><path d="M23 2.5C11.7 2.5 2.5 11.5 2.5 22.7c0 14.2 17.6 31.2 19.4 32.9a1.6 1.6 0 0 0 2.2 0c1.8-1.7 19.4-18.7 19.4-32.9C43.5 11.5 34.3 2.5 23 2.5Z" /><circle cx="23" cy="22.5" r="8.5" /></svg>';
  var shops = ${inline(shops.map(({ nom, latitude, longitude }) => ({ nom, at: [longitude, latitude] })))};
  var customer = ${inline(customer ? [customer.longitude, customer.latitude] : null)};
  var stops = shops.map(function (shop) { return shop.at; }).concat(customer ? [customer] : []);
  try {
    var map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: stops[0], zoom: 15, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
    map.touchZoomRotate.disableRotation();
    map.scrollZoom.disable();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    var add = function (className, html, at, name) {
      var element = document.createElement('div');
      element.className = className; element.innerHTML = html;
      if (name) element.firstChild.textContent = name;
      new maplibregl.Marker({ element: element, anchor: 'bottom' }).setLngLat(at).addTo(map);
    };
    shops.forEach(function (shop) { add('shop', SHOP, shop.at, shop.nom); });
    if (customer) add('customer', PIN, customer);
    var fit = function (points) {
      var bounds = new maplibregl.LngLatBounds();
      points.forEach(function (point) { bounds.extend(point); });
      map.fitBounds(bounds, { padding: 64, maxZoom: 16, duration: 0 });
    };
    fit(stops);
    var draw = function (points, byRoad) {
      var shape = function (count) { return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points.slice(0, Math.max(2, count)) } }; };
      var animate = byRoad && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      var layout = { 'line-cap': 'round', 'line-join': 'round' };
      var paint = { 'line-color': '#8a1538', 'line-width': 5 };
      if (!byRoad) paint['line-dasharray'] = [1, 2];
      map.addSource('trajet', { type: 'geojson', data: shape(animate ? 2 : points.length) });
      map.addLayer({ id: 'trajet-contour', type: 'line', source: 'trajet', layout: layout, paint: { 'line-color': '#fff', 'line-width': 9 } });
      map.addLayer({ id: 'trajet', type: 'line', source: 'trajet', layout: layout, paint: paint });
      fit(points);
      if (!animate) return;
      var begin = performance.now();
      var step = function (now) {
        var progress = Math.min(1, (now - begin) / 800);
        map.getSource('trajet').setData(shape(Math.ceil(points.length * progress)));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var loaded = false;
    map.on('load', function () {
      loaded = true;
      HIDDEN_LAYERS.forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); });
      map.getStyle().layers.forEach(function (layer) {
        if (layer.type !== 'symbol' || HIDDEN_LAYERS.indexOf(layer.id) >= 0 || !layer.layout || !layer.layout['text-field']) return;
        map.setLayoutProperty(layer.id, 'text-field', ['coalesce', ['get', 'name:fr'], ['get', 'name'], ['get', 'name:latin']]);
      });
      var attrib = document.querySelector('.maplibregl-ctrl-attrib');
      if (attrib) attrib.classList.remove('maplibregl-compact-show');
      send({ type: 'ready' });
      if (!customer) return;
      var stop = new AbortController();
      var timer = setTimeout(function () { stop.abort(); }, 8000);
      var path = stops.map(function (point) { return point.join(','); }).join(';');
      fetch('https://router.project-osrm.org/route/v1/driving/' + path + '?overview=full&geometries=geojson', { signal: stop.signal })
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (data) { return data && data.routes && data.routes[0] ? data.routes[0].geometry.coordinates : null; })
        .catch(function () { return null; })
        .then(function (road) { clearTimeout(timer); if (road && road.length) draw([stops[0]].concat(road, [customer]), true); else draw(stops, false); });
    });
    map.on('error', function () { if (!loaded) send({ type: 'failed' }); });
  } catch (error) { send({ type: 'failed' }); }
</script>
</body></html>`;
}
