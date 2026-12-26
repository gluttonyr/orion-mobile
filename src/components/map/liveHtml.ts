import type { MapPoint } from './types';

/** Ce que la page de carte reçoit à chaque nouvelle position. Points au format [longitude, latitude]. */
export type LiveUpdate = { position: [number, number] | null; trajet: [number, number][] | null; ancien: boolean };

/** Carte du suivi : le livreur glisse d'une position à l'autre vers l'épingle du client. L'app appelle window.orionLive(…). */
export function liveHtml(pins: MapPoint[], start: MapPoint) {
  const targets = pins.map((point) => [point.longitude, point.latitude]);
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
  .customer { pointer-events: none; }
  .customer svg { display: block; fill: #8a1538; stroke: #fff; stroke-width: 3; filter: drop-shadow(0 6px 5px rgba(58,8,23,0.3)); }
  .customer circle { fill: #fff; stroke: none; }
  .courier { display: grid; place-items: center; width: 44px; height: 44px; box-sizing: border-box; border: 3px solid #fff; border-radius: 50%; background: #e8a93a; color: #3a0817; box-shadow: 0 4px 14px rgba(20,20,20,0.35); }
  .courier.old { background: #b9b3b5; }
  #center { position: absolute; top: 12px; right: 12px; z-index: 2; display: none; border: 0; border-radius: 999px; background: #fff; color: #8a1538; padding: 11px 16px; font: 700 14px system-ui, sans-serif; box-shadow: 0 4px 12px rgba(20,20,20,0.2); }
</style>
</head><body>
<div id="map"></div><button id="center" type="button">Recentrer</button>
<script>
  var send = function (message) {
    var data = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
    else if (window.parent && window.parent !== window) window.parent.postMessage(data, '*');
  };
  var BIKE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>';
  var PIN = '<svg width="38" height="48" viewBox="0 0 46 58"><path d="M23 2.5C11.7 2.5 2.5 11.5 2.5 22.7c0 14.2 17.6 31.2 19.4 32.9a1.6 1.6 0 0 0 2.2 0c1.8-1.7 19.4-18.7 19.4-32.9C43.5 11.5 34.3 2.5 23 2.5Z" /><circle cx="23" cy="22.5" r="8.5" /></svg>';
  var targets = ${JSON.stringify(targets)};
  var ready = false, waiting = null, courier = null, at = null, frame = 0, free = false;
  try {
    var map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: ${JSON.stringify([start.longitude, start.latitude])}, zoom: 14, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
    map.touchZoomRotate.disableRotation();
    map.scrollZoom.disable();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    var add = function (className, html, point, anchor) {
      var element = document.createElement('div');
      element.className = className; element.innerHTML = html;
      return new maplibregl.Marker({ element: element, anchor: anchor }).setLngLat(point).addTo(map);
    };
    targets.forEach(function (point) { add('customer', PIN, point, 'bottom'); });
    var center = document.getElementById('center');
    var fit = function (duration) {
      var points = at ? [at].concat(targets) : targets;
      if (!points.length) return;
      var bounds = new maplibregl.LngLatBounds(points[0], points[0]);
      points.forEach(function (point) { bounds.extend(point); });
      map.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: duration });
    };
    // Si la personne déplace la carte, on ne la ramène plus de force : elle peut recentrer d'un geste.
    var release = function (event) { if (event.originalEvent) { free = true; center.style.display = 'block'; } };
    map.on('dragstart', release); map.on('zoomstart', release);
    center.onclick = function () { free = false; center.style.display = 'none'; fit(500); };
    var glide = function (to) {
      cancelAnimationFrame(frame);
      var from = at; at = to;
      var begin = performance.now();
      var step = function (now) {
        var p = Math.min(1, Math.max(0, (now - begin) / 1200));
        courier.setLngLat([from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p]);
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    window.orionLive = function (update) {
      if (!ready) { waiting = { position: update.position, trajet: update.trajet || (waiting && waiting.trajet), ancien: update.ancien }; return; }
      if (!update.position) { if (!free) fit(0); return; }
      var first = !courier;
      if (first) { at = update.position; courier = add('courier', BIKE, at, 'center'); } else glide(update.position);
      courier.getElement().classList.toggle('old', update.ancien);
      if (update.trajet) map.getSource('trajet').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: update.trajet } });
      if (!free) fit(first ? 0 : 800);
    };
    map.on('load', function () {
      ready = true;
      var attrib = document.querySelector('.maplibregl-ctrl-attrib');
      if (attrib) attrib.classList.remove('maplibregl-compact-show');
      var layout = { 'line-cap': 'round', 'line-join': 'round' };
      map.addSource('trajet', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'trajet-contour', type: 'line', source: 'trajet', layout: layout, paint: { 'line-color': '#fff', 'line-width': 9 } });
      map.addLayer({ id: 'trajet', type: 'line', source: 'trajet', layout: layout, paint: { 'line-color': '#8a1538', 'line-width': 5 } });
      send({ type: 'ready' });
      if (waiting) window.orionLive(waiting);
    });
    map.on('error', function () { if (!ready) send({ type: 'failed' }); });
  } catch (error) { send({ type: 'failed' }); }
</script>
</body></html>`;
}
