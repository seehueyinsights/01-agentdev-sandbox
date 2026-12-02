import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import pino from 'pino';
import pinoHttpModule from 'pino-http';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { WeatherSnapshot } from '../weather.js';

const pinoHttp = pinoHttpModule.default ?? pinoHttpModule;

const weather: WeatherSnapshot = {
  condition: 'Cloudy',
  observed_at: '2026-05-04T00:00:00Z',
  source: 'test',
  area: 'Bishan',
  valid_period_text: 'Now',
  temperature_c: 29,
  humidity_percent: 80,
  rainfall_mm: 0,
  wind_speed_knots: 4,
  wind_direction_degrees: 180,
  forecast_low_c: 25,
  forecast_high_c: 32,
  uv_index: 7,
  psi_twenty_four_hourly: 42,
  pm25_one_hourly: 9,
  air_quality_region: 'central',
  forecast_periods: [{ label: 'Now', forecast: 'Cloudy' }],
  daily_forecast: [
    { date: '2026-05-04', forecast: 'Cloudy', temperature_low_c: 25, temperature_high_c: 32 },
  ],
};

describe('locations API', () => {
  let tempDir: string;
  let app: Awaited<ReturnType<typeof import('../server.js').createApp>>;

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'weather-starter-test-'));
    process.env.DATABASE_PATH = join(tempDir, 'weather.db');
    process.env.LOG_LEVEL = 'silent';

    const { createApp } = await import('../server.js');
    app = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          return weather;
        },
        async listAreas() {
          return [{ name: 'Bishan', latitude: 1.350772, longitude: 103.839 }];
        },
      },
    });
  });

  afterAll(async () => {
    const { closeDatabase } = await import('../db.js');
    closeDatabase();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('reports a healthy server', async () => {
    const response = await request(app).get('/health').expect(200);

    expect(response.body).toEqual({ status: 'healthy' });
  });

  it('accepts valid frontend interaction logs', async () => {
    await request(app)
      .post('/api/logs')
      .send({ event: 'location_added', metadata: { source: 'map' }, page: '/locations' })
      .expect(204);
  });

  it.each([
    ['missing event', {}],
    ['invalid event', { event: 'Location Added' }],
  ])('returns 422 for %s', async (_label, body) => {
    const response = await request(app).post('/api/logs').send(body).expect(422);

    expect(response.body).toEqual({ detail: 'event is required' });
  });

  it('refreshes weather when a location is created', async () => {
    const response = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.35, longitude: 103.85 })
      .expect(201);

    expect(response.body).toMatchObject({
      id: 1,
      latitude: 1.35,
      longitude: 103.85,
      weather: {
        condition: 'Cloudy',
        area: 'Bishan',
        temperature_c: 29,
      },
    });

    const listResponse = await request(app).get('/api/locations').expect(200);
    expect(listResponse.body.locations).toHaveLength(1);
    expect(listResponse.body.locations[0].weather.condition).toBe('Cloudy');
  });

  it('deletes a location by id', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.3, longitude: 103.8 })
      .expect(201);

    await request(app).delete(`/api/locations/${created.body.id}`).expect(204);

    const listResponse = await request(app).get('/api/locations').expect(200);
    expect(listResponse.body.locations.map((l: { id: number }) => l.id)).not.toContain(
      created.body.id,
    );
    await request(app).get(`/api/locations/${created.body.id}`).expect(404);
  });

  it('returns a location by id', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.31, longitude: 103.82 })
      .expect(201);

    const response = await request(app).get(`/api/locations/${created.body.id}`).expect(200);

    expect(response.body).toMatchObject({
      id: created.body.id,
      latitude: 1.31,
      longitude: 103.82,
      weather: { condition: 'Cloudy' },
    });
  });

  it('returns 404 for an unknown location', async () => {
    const response = await request(app).get('/api/locations/99999').expect(404);

    expect(response.body).toEqual({ detail: 'Location not found' });
  });

  it.each([
    ['non-numeric latitude', { latitude: 'north', longitude: 103.84 }],
    ['missing longitude', { latitude: 1.35 }],
    ['latitude below the bounds', { latitude: 1.09, longitude: 103.84 }],
    ['longitude above the bounds', { latitude: 1.35, longitude: 104.11 }],
  ])('returns 422 when creating a location with %s', async (_label, body) => {
    const response = await request(app).post('/api/locations').send(body).expect(422);

    expect(response.body.detail).toBeTruthy();
  });

  it('rejects duplicate locations', async () => {
    const coordinates = { latitude: 1.32, longitude: 103.83 };
    await request(app).post('/api/locations').send(coordinates).expect(201);

    const response = await request(app).post('/api/locations').send(coordinates).expect(409);

    expect(response.body).toEqual({ detail: 'Location already exists' });
  });

  it('creates a location without weather when the refresh fails', async () => {
    const { WeatherProviderError } = await import('../weather.js');
    const { createApp } = await import('../server.js');
    const failingApp = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          throw new WeatherProviderError('Weather provider returned HTTP 503');
        },
        async listAreas() {
          return [];
        },
      },
    });

    const response = await request(failingApp)
      .post('/api/locations')
      .send({ latitude: 1.36, longitude: 103.86 })
      .expect(201);

    expect(response.body).toMatchObject({
      latitude: 1.36,
      longitude: 103.86,
      weather: { condition: 'Not refreshed', source: 'not-refreshed' },
    });
  });

  it('refreshes an existing location', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.33, longitude: 103.84 })
      .expect(201);

    const response = await request(app)
      .post(`/api/locations/${created.body.id}/refresh`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: created.body.id,
      weather: { condition: 'Cloudy', temperature_c: 29 },
    });
  });

  it('returns 502 when refreshing weather fails', async () => {
    const created = await request(app)
      .post('/api/locations')
      .send({ latitude: 1.34, longitude: 103.85 })
      .expect(201);
    const { WeatherProviderError } = await import('../weather.js');
    const { createApp } = await import('../server.js');
    const failingApp = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          throw new WeatherProviderError('Weather provider returned HTTP 503');
        },
        async listAreas() {
          return [];
        },
      },
    });

    const response = await request(failingApp)
      .post(`/api/locations/${created.body.id}/refresh`)
      .expect(502);

    expect(response.body).toEqual({ detail: 'Weather provider returned HTTP 503' });
  });

  it('returns 502 when no nearest forecast area is available', async () => {
    const { createApp } = await import('../server.js');
    const emptyAreasApp = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          return weather;
        },
        async listAreas() {
          return [];
        },
      },
    });

    const response = await request(emptyAreasApp)
      .get('/api/areas/nearest')
      .query({ latitude: 1.35, longitude: 103.84 })
      .expect(502);

    expect(response.body).toEqual({ detail: 'No forecast areas are available' });
  });

  it('lists selectable areas', async () => {
    const response = await request(app).get('/api/areas').expect(200);

    expect(response.body).toEqual({
      areas: [{ name: 'Bishan', latitude: 1.350772, longitude: 103.839 }],
    });
  });

  it('returns 502 when the area list cannot be loaded', async () => {
    const { WeatherProviderError } = await import('../weather.js');
    const { createApp } = await import('../server.js');
    const failingApp = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          return weather;
        },
        async listAreas() {
          throw new WeatherProviderError('Weather provider returned HTTP 503');
        },
      },
    });

    const response = await request(failingApp).get('/api/areas').expect(502);

    expect(response.body).toEqual({ detail: 'Weather provider returned HTTP 503' });
  });

  it('returns the nearest area for a position inside Singapore', async () => {
    const response = await request(app)
      .get('/api/areas/nearest')
      .query({ latitude: 1.35, longitude: 103.84 })
      .expect(200);

    expect(response.body).toEqual({
      area: { name: 'Bishan', latitude: 1.350772, longitude: 103.839 },
    });
  });

  it.each([
    ['non-numeric latitude', { latitude: 'north', longitude: 103.84 }],
    ['missing longitude', { latitude: 1.35 }],
    ['latitude below the bounds', { latitude: 1.09, longitude: 103.84 }],
    ['longitude above the bounds', { latitude: 1.35, longitude: 104.11 }],
  ])('returns 422 for %s', async (_label, query) => {
    const response = await request(app).get('/api/areas/nearest').query(query).expect(422);

    expect(response.body.detail).toBeTruthy();
  });

  it('returns 502 when the nearest-area lookup cannot load areas', async () => {
    const { WeatherProviderError } = await import('../weather.js');
    const { createApp } = await import('../server.js');
    const failingApp = await createApp({
      serveFrontend: false,
      enableRequestLogging: false,
      weatherClient: {
        async getCurrentWeather() {
          return weather;
        },
        async listAreas() {
          throw new WeatherProviderError('Weather provider returned HTTP 503');
        },
      },
    });

    const response = await request(failingApp)
      .get('/api/areas/nearest')
      .query({ latitude: 1.35, longitude: 103.84 })
      .expect(502);

    expect(response.body).toEqual({ detail: 'Weather provider returned HTTP 503' });
  });

  it('logs the request path without the coordinates in the query string', async () => {
    // Loaded here, after beforeAll sets DATABASE_PATH: the router and server import db.ts at load time.
    const { createLocationsRouter } = await import('./locations.js');
    const { requestLogSerializer } = await import('../server.js');
    const lines: string[] = [];
    const logger = pino({}, { write: (line: string) => lines.push(line) });
    const loggedApp = express();
    loggedApp.use(pinoHttp({ logger, serializers: { req: requestLogSerializer } }));
    loggedApp.use(
      '/api',
      createLocationsRouter({
        weatherClient: {
          async getCurrentWeather() {
            return weather;
          },
          async listAreas() {
            return [{ name: 'Bishan', latitude: 1.350772, longitude: 103.839 }];
          },
        },
      }),
    );

    await request(loggedApp)
      .get('/api/areas/nearest')
      .query({ latitude: 1.35, longitude: 103.84 })
      .expect(200);

    const output = lines.join('');
    expect(output).toContain('/api/areas/nearest');
    expect(output).not.toContain('latitude');
    expect(output).not.toContain('1.35');
    expect(output).not.toContain('103.84');
  });

  it('returns 404 when deleting an unknown location', async () => {
    const response = await request(app).delete('/api/locations/99999').expect(404);

    expect(response.body).toEqual({ detail: 'Location not found' });
  });
});
