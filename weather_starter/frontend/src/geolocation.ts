export interface Coordinates {
  latitude: number;
  longitude: number;
}

export class PositionError extends Error {
  reason: 'denied' | 'unavailable' | 'timeout';

  constructor(reason: 'denied' | 'unavailable' | 'timeout') {
    super(reason);
    this.name = 'PositionError';
    this.reason = reason;
  }
}

// GeolocationPositionError codes: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT.
const POSITION_REASONS: Record<number, PositionError['reason']> = {
  1: 'denied',
  2: 'unavailable',
  3: 'timeout',
};

// Coarse accuracy, a 30 second limit, and a recent fix (up to 5 minutes old) may be reused.
const POSITION_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 30_000,
  maximumAge: 5 * 60_000,
};

export function currentPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new PositionError('unavailable'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) => reject(new PositionError(POSITION_REASONS[error.code] ?? 'unavailable')),
      POSITION_OPTIONS,
    );
  });
}
