import { afterEach, describe, expect, it, vi } from 'vitest';
import { nearestForecastArea, SingaporeWeatherClient, WeatherProviderError } from './weather.js';

const twoHourPayload = {
  code: 0,
  data: {
    area_metadata: [
      { name: 'Bishan', label_location: { latitude: 1.350772, longitude: 103.839 } },
      { name: 'Bedok', label_location: { latitude: 1.321, longitude: 103.924 } },
    ],
    items: [
      {
        update_timestamp: '2026-05-04T12:00:00+08:00',
        timestamp: '2026-05-04T11:55:00+08:00',
        valid_period: { text: 'Midday to 2.00 pm' },
        forecasts: [
          { area: 'Bishan', forecast: 'Thundery Showers' },
          { area: 'Bedok', forecast: 'Cloudy' },
        ],
      },
    ],
  },
};

const station = { id: 'S1', location: { latitude: 1.35, longitude: 103.84 } };
const stationReading = (value: number) => ({
  code: 0,
  data: {
    stations: [station],
    readings: [{ timestamp: '2026-05-04T12:00:00+08:00', data: [{ stationId: 'S1', value }] }],
  },
});

const metricPayloads: Record<string, unknown> = {
  '/v2/real-time/api/two-hr-forecast': twoHourPayload,
  '/v2/real-time/api/air-temperature': stationReading(29),
  '/v2/real-time/api/relative-humidity': stationReading(80),
  '/v2/real-time/api/rainfall': stationReading(0.4),
  '/v2/real-time/api/wind-speed': stationReading(4),
  '/v2/real-time/api/wind-direction': stationReading(180),
  '/v2/real-time/api/uv': {
    code: 0,
    data: {
      records: [{ updatedTimestamp: '2026-05-04T12:00:00+08:00', index: [{ value: 7 }] }],
    },
  },
  '/v2/real-time/api/psi': {
    code: 0,
    data: {
      regionMetadata: [{ name: 'central', labelLocation: { latitude: 1.35, longitude: 103.82 } }],
      items: [
        {
          updatedTimestamp: '2026-05-04T12:00:00+08:00',
          readings: { psi_twenty_four_hourly: { central: 42 } },
        },
      ],
    },
  },
  '/v2/real-time/api/pm25': {
    code: 0,
    data: {
      items: [
        {
          updatedTimestamp: '2026-05-04T12:00:00+08:00',
          readings: { pm25_one_hourly: { central: 9 } },
        },
      ],
    },
  },
  '/v2/real-time/api/twenty-four-hr-forecast': {
    code: 0,
    data: {
      records: [
        {
          updatedTimestamp: '2026-05-04T11:40:00+08:00',
          general: { temperature: { low: 25, high: 32 } },
          periods: [
            {
              timePeriod: { text: 'Afternoon' },
              regions: { central: { text: 'Cloudy' } },
            },
          ],
        },
      ],
    },
  },
  '/v1/environment/4-day-weather-forecast': {
    items: [
      {
        update_timestamp: '2026-05-04T05:00:00+08:00',
        forecasts: [
          {
            date: '2026-05-05',
            forecast: 'Fair',
            temperature: { low: 24, high: 33 },
          },
        ],
      },
    ],
  },
};

function stubProvider(failingPath?: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const path = Object.keys(metricPayloads).find((key) => url.endsWith(key));
      if (!path) return new Response('not found', { status: 404 });
      if (path === failingPath) return new Response('down', { status: 503 });
      return Response.json(metricPayloads[path]);
    }),
  );
}

describe('SingaporeWeatherClient.getCurrentWeather', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the forecast for the area nearest the coordinates', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(twoHourPayload)),
    );

    const snapshot = await new SingaporeWeatherClient().getCurrentWeather(1.35, 103.84);

    expect(snapshot).toMatchObject({
      condition: 'Thundery Showers',
      area: 'Bishan',
      valid_period_text: 'Midday to 2.00 pm',
      source: 'api-open.data.gov.sg',
    });
  });

  it('propagates provider failures instead of returning a placeholder condition', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('down', { status: 503 })),
    );

    await expect(
      new SingaporeWeatherClient().getCurrentWeather(1.35, 103.84),
    ).rejects.toBeInstanceOf(WeatherProviderError);
  });

  it('fills every metric from its endpoint', async () => {
    stubProvider();

    const snapshot = await new SingaporeWeatherClient().getCurrentWeather(1.35, 103.84);

    expect(snapshot).toMatchObject({
      condition: 'Thundery Showers',
      temperature_c: 29,
      humidity_percent: 80,
      rainfall_mm: 0.4,
      wind_speed_knots: 4,
      wind_direction_degrees: 180,
      uv_index: 7,
      psi_twenty_four_hourly: 42,
      pm25_one_hourly: 9,
      air_quality_region: 'central',
      forecast_low_c: 25,
      forecast_high_c: 32,
      forecast_periods: [{ label: 'Afternoon', forecast: 'Cloudy' }],
      daily_forecast: [
        { date: '2026-05-05', forecast: 'Fair', temperature_low_c: 24, temperature_high_c: 33 },
      ],
    });
  });

  it('keeps other metrics when one optional endpoint fails', async () => {
    stubProvider('/v2/real-time/api/wind-speed');

    const snapshot = await new SingaporeWeatherClient().getCurrentWeather(1.35, 103.84);

    expect(snapshot).toMatchObject({
      condition: 'Thundery Showers',
      wind_speed_knots: null,
      temperature_c: 29,
      uv_index: 7,
    });
  });
});

describe('SingaporeWeatherClient.listAreas', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns sorted areas with label coordinates and skips malformed entries', async () => {
    const payload = structuredClone(twoHourPayload);
    payload.data.area_metadata.push(
      { name: '', label_location: { latitude: 1.3, longitude: 103.8 } },
      { name: 'Missing', label_location: { latitude: null, longitude: 103.8 } } as never,
      { name: 'Broken', label_location: { latitude: Number.NaN, longitude: 103.8 } },
    );
    const fetchMock = vi.fn(async () => Response.json(payload));
    vi.stubGlobal('fetch', fetchMock);

    const client = new SingaporeWeatherClient();
    const areas = await client.listAreas();

    expect(areas).toEqual([
      { name: 'Bedok', latitude: 1.321, longitude: 103.924 },
      { name: 'Bishan', latitude: 1.350772, longitude: 103.839 },
    ]);

    await client.listAreas();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('propagates provider failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('down', { status: 503 })),
    );

    await expect(new SingaporeWeatherClient().listAreas()).rejects.toBeInstanceOf(
      WeatherProviderError,
    );
  });
});

describe('nearestForecastArea', () => {
  const areas = [
    { name: 'Bishan', latitude: 1.350772, longitude: 103.839 },
    { name: 'Bedok', latitude: 1.321, longitude: 103.924 },
    { name: 'Changi', latitude: 1.3, longitude: 104.0 },
  ];

  it('returns the area with the smallest great-circle distance', () => {
    expect(nearestForecastArea(areas, 1.349, 103.841)?.name).toBe('Bishan');
    expect(nearestForecastArea(areas, 1.32, 103.92)?.name).toBe('Bedok');
  });

  it('breaks equal distances by sorting the area names', () => {
    const tied = [
      { name: 'Zeta', latitude: 1.3, longitude: 103.8 },
      { name: 'Alpha', latitude: 1.3, longitude: 103.8 },
    ];

    expect(nearestForecastArea(tied, 1.3, 103.8)?.name).toBe('Alpha');
    expect(nearestForecastArea([...tied].reverse(), 1.3, 103.8)?.name).toBe('Alpha');
  });

  it('returns null when there are no areas', () => {
    expect(nearestForecastArea([], 1.3, 103.8)).toBeNull();
  });
});

describe('SingaporeWeatherClient rate limiting', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('retries rate-limited requests until one succeeds', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('limited', { status: 429 }))
      .mockResolvedValueOnce(new Response('limited', { status: 429 }))
      .mockResolvedValueOnce(Response.json(metricPayloads['/v2/real-time/api/uv']));
    vi.stubGlobal('fetch', fetchMock);

    const pending = new SingaporeWeatherClient().fetchUvIndex();
    await vi.advanceTimersByTimeAsync(20_000);

    await expect(pending).resolves.toMatchObject({ value: 7 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
