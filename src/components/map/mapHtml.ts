import type { MapPoint } from './types';

/**
 * Page de carte affichée dans une WebView : carte vectorielle OpenFreeMap (données OpenStreetMap) dessinée par MapLibre.
 * Gratuite, sans clé ni carte bancaire, et compatible Expo Go. Les lieux sont cliquables et leurs noms en français.
 *
 * Messages envoyés à l'application : { type: 'ready' | 'failed' | 'dragstart' | 'moveend' | 'poi', ... }.
 * Commande reçue : window.orionGoTo(lat, lng, zoom).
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
</style>
</head><body>
<div id="map"></div>
<script>
  var send = function (message) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message)); };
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
    });
    map.on('error', function () { if (!loaded) send({ type: 'failed' }); });
    map.on('dragstart', function () { send({ type: 'dragstart' }); });
    map.on('moveend', function (event) {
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
