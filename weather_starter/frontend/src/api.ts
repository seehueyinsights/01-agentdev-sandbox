import type { CreateLocationPayload, ForecastArea, Location, NearestAreaResponse } from './types';

const API_BASE = '/api';

interface LocationsResponse {
  locations: Location[];
}

interface AreasResponse {
  areas: ForecastArea[];
}

interface ErrorBody {
  detail?: string;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as ErrorBody;
    throw new ApiError(error.detail || 'Request failed', response.status);
  }
  if (response.status === 204) return null as T;
  return (await response.json()) as T;
}

export const listLocations = () => request<LocationsResponse>('/locations');

export const listAreas = async () => (await request<AreasResponse>('/areas')).areas;

export const nearestArea = async (latitude: number, longitude: number) => {
  const query = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude) });
  return (await request<NearestAreaResponse>(`/areas/nearest?${query}`)).area;
};

export const createLocation = (payload: CreateLocationPayload) =>
  request<Location>('/locations', { method: 'POST', body: JSON.stringify(payload) });

export const refreshLocation = (id: number) =>
  request<Location>(`/locations/${id}/refresh`, { method: 'POST' });

export const deleteLocation = (id: number) =>
  request<null>(`/locations/${id}`, { method: 'DELETE' });

export function logInteraction(event: string, metadata: object = {}) {
  const page = typeof window === 'undefined' ? undefined : window.location.pathname;
  void fetch(`${API_BASE}/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, metadata, page }),
    keepalive: true,
  }).catch(() => {});
}
