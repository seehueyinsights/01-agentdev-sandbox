import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useStore } from '../state/store';
import { CloseIcon, ExpandIcon } from './icons';
import { formatTemperature } from './format';
import type { Location } from '../types';

const SINGAPORE_CENTER: [number, number] = [1.3521, 103.8198];
const SINGAPORE_BOUNDS: [[number, number], [number, number]] = [
  [1.23, 103.6],
  [1.47, 104.1],
];
const MAP_ZOOM = 12;

interface MapLayerProps {
  locations: Location[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  expanded: boolean;
}

function MapLayer({ locations, selectedId, onSelect, expanded }: MapLayerProps) {
  const map = useMap();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => map.invalidateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [expanded, map]);

  useEffect(() => {
    const bounds = L.latLngBounds(SINGAPORE_BOUNDS);
    locations.forEach((location) => bounds.extend([location.latitude, location.longitude]));
    map.fitBounds(bounds, { padding: [8, 8], maxZoom: MAP_ZOOM });
  }, [locations, map]);

  return (
    <>
      {locations.map((location) => {
        const temperature = formatTemperature(location.weather.temperature_c);
        const isSelected = selectedId === location.id;
        const icon = L.divIcon({
          className: `weather-map-marker${isSelected ? ' weather-map-marker-selected' : ''}`,
          html: `<span class="weather-map-label">${temperature}</span><span class="weather-map-dot"></span>`,
          iconSize: [76, 58],
          iconAnchor: [38, 52],
        });

        return (
          <Marker
            key={location.id}
            position={[location.latitude, location.longitude]}
            icon={icon}
            zIndexOffset={isSelected ? 1000 : 0}
            eventHandlers={{ click: () => onSelect(location.id) }}
            aria-label={`${temperature} at ${location.weather.area ?? 'saved location'}`}
          />
        );
      })}
    </>
  );
}

interface WeatherMapProps {
  locations: Location[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  expanded: boolean;
}

function WeatherMap({ locations, selectedId, onSelect, expanded }: WeatherMapProps) {
  const center = useMemo<[number, number]>(() => {
    if (locations.length === 1) return [locations[0].latitude, locations[0].longitude];
    return SINGAPORE_CENTER;
  }, [locations]);

  return (
    <MapContainer
      center={center}
      zoom={MAP_ZOOM}
      scrollWheelZoom={expanded}
      zoomControl={expanded}
      zoomSnap={0}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapLayer
        locations={locations}
        selectedId={selectedId}
        onSelect={onSelect}
        expanded={expanded}
      />
    </MapContainer>
  );
}

function MapSurface({ locations, selectedId, onSelect, expanded }: WeatherMapProps) {
  return (
    <div className={expanded ? 'h-full min-h-0 w-full' : 'h-72 w-full sm:h-80'}>
      <WeatherMap
        locations={locations}
        selectedId={selectedId}
        onSelect={onSelect}
        expanded={expanded}
      />
    </div>
  );
}

export function MapCard() {
  const { locations, selectedId, select } = useStore();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-xl">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-white/95">Locations</h2>
            <p className="mt-0.5 text-xs text-white/55">
              {locations.length === 0 ? 'Add a location to place a pin' : 'Saved locations'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand locations map"
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/[0.16]"
          >
            <ExpandIcon className="h-3.5 w-3.5" />
            <span>Expand</span>
          </button>
        </header>
        <MapSurface
          locations={locations}
          selectedId={selectedId}
          onSelect={select}
          expanded={false}
        />
      </section>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded locations map"
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-3 backdrop-blur-xl sm:p-5"
        >
          <header className="flex shrink-0 items-center justify-between pb-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Locations</h2>
              <p className="text-xs text-white/55">Click a pin to view its weather</p>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close expanded map"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white/80 hover:bg-white/[0.16]"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/15">
            <MapSurface locations={locations} selectedId={selectedId} onSelect={select} expanded />
          </div>
        </div>
      )}
    </>
  );
}
