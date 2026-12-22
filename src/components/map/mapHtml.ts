import type { MapPoint } from './types';

/**
 * Page de carte affichée dans une WebView : carte vectorielle OpenFreeMap (données OpenStreetMap) dessinée par MapLibre.
 * Gratuite, sans clé ni carte bancaire, et compatible Expo Go. Les lieux sont cliquables et leurs noms en français.
 *
 * Messages envoyés à l'application : { type: 'ready' | 'failed' | 'dragstart' | 'moveend' | 'poi', ... }.
 * Commande reçue : window.orionGoTo(lat, lng, zoom).
 * L'épingle fixe au centre est dessinée ici (même forme que sur le site) : elle se soulève pendant que la carte bouge.
 */
export function mapHtml(start: MapPoint, zoom: number) {
  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.css" />
<script src="https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; width: 100%; background: #f8f4f0; }
  .maplibregl-ctrl-attrib { font-size: 10px; }
  .maplibregl-ctrl-bottom-right { bottom: 8px; right: 4px; }
  .maplibregl-ctrl-group { border-radius: 14px !important; box-shadow: 0 4px 12px rgba(20,20,20,0.18) !important; }
  .pin { position: absolute; z-index: 2; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; }
  .pin svg { position: absolute; left: -21px; bottom: 0; fill: #7a1232; stroke: #fff; stroke-width: 3; filter: drop-shadow(0 6px 5px rgba(58,8,23,0.3)); transition: transform 180ms cubic-bezier(0.23,1,0.32,1); }
  .pin svg circle { fill: #fff; stroke: none; }
  .pin .ground { position: absolute; left: -7px; top: -3px; width: 14px; height: 6px; border-radius: 50%; background: rgba(58,8,23,0.35); transition: transform 180ms cubic-bezier(0.23,1,0.32,1), opacity 180ms; }
  .pin .ground::after { content: ""; position: absolute; inset: -7px -10px; border-radius: 50%; border: 2px solid rgba(122,18,50,0.35); animation: pulse 1.8s cubic-bezier(0.23,1,0.32,1) infinite; }
  .pin.moving svg { transform: translateY(-14px) scale(1.04); }
  .pin.moving .ground { transform: scale(0.7); opacity: 0.6; }
  .pin.moving .ground::after { animation: none; opacity: 0; }
  @keyframes pulse { from { transform: scale(0.4); opacity: 1; } to { transform: scale(1.3); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .pin svg, .pin .ground { transition: none; } .pin .ground::after { animation: none; } }
</style>
</head><body>
<div id="map"></div>
<div class="pin" id="pin" hidden><span class="ground"></span><svg width="42" height="53" viewBox="0 0 46 58"><path d="M23 2.5C11.7 2.5 2.5 11.5 2.5 22.7c0 14.2 17.6 31.2 19.4 32.9a1.6 1.6 0 0 0 2.2 0c1.8-1.7 19.4-18.7 19.4-32.9C43.5 11.5 34.3 2.5 23 2.5Z" /><circle cx="23" cy="22.5" r="8.5" /></svg></div>
<script>
  // Téléphone : WebView. Version web de l'app : la page est dans un cadre, on parle à la page parente.
  var send = function (message) {
    var data = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
    else if (window.parent && window.parent !== window) window.parent.postMessage(data, '*');
  };
  var POI_LAYERS = ['poi_r1', 'poi_r7', 'poi_r20', 'poi_transit'];
  var HIDDEN_LAYERS = ['highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us', 'road_one_way_arrow', 'road_one_way_arrow_opposite'];
  try {
    var map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [${start.longitude}, ${start.latitude}],
      zoom: ${zoom},
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    var pin = document.getElementById('pin');
    map.on('movestart', function () { pin.classList.add('moving'); });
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
      pin.hidden = false;
      send({ type: 'ready' });
    });
    map.on('error', function () { if (!loaded) send({ type: 'failed' }); });
    map.on('dragstart', function () { send({ type: 'dragstart' }); });
    map.on('moveend', function (event) {
      pin.classList.remove('moving');
      var c = map.getCenter();
      send({ type: 'moveend', latitude: c.lat, longitude: c.lng, user: Boolean(event.originalEvent) || Boolean(event.orion) });
    });
    POI_LAYERS.forEach(function (id) {
      map.on('click', id, function (event) {
        var feature = event.features && event.features[0];
        if (!feature || feature.geometry.type !== 'Point') return;
        var c = feature.geometry.coordinates;
        send({ type: 'poi', latitude: c[1], longitude: c[0], name: String((feature.properties && feature.properties.name) || '') });
        map.flyTo({ center: c, zoom: Math.max(17, map.getZoom()), speed: 1.6 }, { orion: true });
      });
    });
    window.orionGoTo = function (lat, lng, zoom) {
      map.flyTo({ center: [lng, lat], zoom: Math.max(zoom, map.getZoom()), speed: 1.6 }, { orion: true });
    };
  } catch (error) {
    send({ type: 'failed' });
  }
</script>
</body></html>`;
}
