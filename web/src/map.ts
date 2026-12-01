import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import type { Venue } from '../../src/shared/types';
import { esc } from './dom';

export interface VenueMap {
  update(venues: Venue[], favs: Set<string>, fit: boolean): void;
  focus(id: string): void;
  invalidate(): void;
}

const ISRAEL_CENTER: L.LatLngTuple = [31.7, 34.95];

export function createMap(el: HTMLElement, onSelect: (id: string) => void): VenueMap {
  const map = L.map(el, { zoomControl: true, attributionControl: true }).setView(ISRAEL_CENTER, 8);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);

  const cluster = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 45 });
  map.addLayer(cluster);
  const markers = new Map<string, L.Marker>();

  return {
    update(venues, favs, fit) {
      cluster.clearLayers();
      markers.clear();
      for (const v of venues) {
        const icon = L.divIcon({
          className: '',
          html: `<div class="pin ${favs.has(v.id) ? 'fav' : ''}"></div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 22],
          popupAnchor: [0, -20],
        });
        const m = L.marker([v.lat, v.lng], { icon, title: v.name });
        m.bindPopup(
          `<strong>${esc(v.name)}</strong><br>${esc(v.city)}<br><button type="button" class="link" data-open="${esc(v.id)}">לפרטים</button>`,
        );
        m.on('popupopen', (e) => {
          const btn = (e as L.PopupEvent).popup.getElement()?.querySelector<HTMLButtonElement>('[data-open]');
          btn?.addEventListener('click', () => onSelect(v.id), { once: true });
        });
        markers.set(v.id, m);
        cluster.addLayer(m);
      }
      if (fit && venues.length) {
        map.fitBounds(L.latLngBounds(venues.map((v) => [v.lat, v.lng] as L.LatLngTuple)), {
          padding: [40, 40],
          maxZoom: 13,
        });
      }
    },
    focus(id) {
      const m = markers.get(id);
      if (!m) return;
      cluster.zoomToShowLayer(m, () => m.openPopup());
    },
    invalidate() {
      map.invalidateSize();
    },
  };
}
