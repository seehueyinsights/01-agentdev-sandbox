import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ApiError,
  listLocations,
  createLocation,
  nearestArea,
  refreshLocation,
  deleteLocation,
  logInteraction,
} from '../api';
import { currentPosition, PositionError } from '../geolocation';
import type {
  CreateLocationPayload,
  DetectOutcome,
  ForecastArea,
  Location,
  ProviderProps,
  StoreValue,
} from '../types';

const StoreContext = createContext<StoreValue | null>(null);

class OutsideSingaporeError extends Error {}

export function detectNoticeMessage(outcome: DetectOutcome, area?: ForecastArea): string | null {
  const name = area?.name ?? 'your nearest area';
  switch (outcome) {
    case 'added':
      return `Added ${name}.`;
    case 'already_tracking':
      return `Already tracking ${name}.`;
    case 'outside_singapore':
      return 'You appear to be outside Singapore, so no location was added.';
    default:
      return null;
  }
}

export function detectErrorMessage(outcome: DetectOutcome): string | null {
  switch (outcome) {
    case 'denied':
      return 'Location access is blocked. Allow location for this site in your browser settings, then try again.';
    case 'unavailable':
      return 'Your position is unavailable. Use the area picker, or open the app on localhost.';
    case 'timeout':
      return 'Finding your position took too long. Try again.';
    case 'failed':
      return 'Could not find your nearest area. Try again or use the area picker.';
    default:
      return null;
  }
}

export function StoreProvider({ children }: ProviderProps) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);
  const [refreshingId, setRefreshingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<Location[]> => {
    try {
      const data = await listLocations();
      setLocations(data.locations);
      setError(null);
      return data.locations;
    } catch (err) {
      setError(err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load-on-mount syncs API → React state
    load().then((next) => {
      if (next.length > 0) setSelectedId((current) => current ?? next[0].id);
    });
  }, [load]);

  const effectiveSelectedId = (() => {
    if (locations.length === 0) return null;
    return locations.some((l) => l.id === selectedId) ? selectedId : locations[0].id;
  })();

  const create = useCallback(
    async (payload: CreateLocationPayload) => {
      setError(null);
      setNotice(null);
      logInteraction('location_create_submitted');
      try {
        const created = await createLocation(payload);
        const next = await load();
        const targetId = created?.id ?? next[next.length - 1]?.id;
        if (targetId) setSelectedId(targetId);
        setIsAdding(false);
        logInteraction('location_created', { locationId: targetId });
      } catch (err) {
        setError(err);
        logInteraction('location_create_failed', {
          error: err instanceof Error ? err.message : 'Unknown error',
        });
        throw err;
      }
    },
    [load],
  );

  const detectNearest = useCallback(async () => {
    setIsDetecting(true);
    setError(null);
    setNotice(null);

    let outcome: DetectOutcome = 'failed';
    let area: ForecastArea | undefined;
    let targetId: number | undefined;
    try {
      const position = await currentPosition();
      try {
        area = await nearestArea(position.latitude, position.longitude);
      } catch (err) {
        // Only the nearest-area lookup returns 422 for an outside-Singapore position.
        if (err instanceof ApiError && err.status === 422) throw new OutsideSingaporeError();
        throw err;
      }
      try {
        targetId = (await createLocation({ latitude: area.latitude, longitude: area.longitude }))
          .id;
        outcome = 'added';
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 409)) throw err;
        outcome = 'already_tracking';
      }
      const next = await load();
      if (outcome === 'already_tracking') {
        targetId = next.find(
          (l) => l.latitude === area?.latitude && l.longitude === area?.longitude,
        )?.id;
      }
    } catch (err) {
      if (err instanceof PositionError) outcome = err.reason;
      else if (err instanceof OutsideSingaporeError) outcome = 'outside_singapore';
    }

    if (targetId) setSelectedId(targetId);
    const message = detectNoticeMessage(outcome, area);
    if (message) {
      setNotice(message);
      if (outcome !== 'outside_singapore') setIsAdding(false);
    } else {
      setError(new Error(detectErrorMessage(outcome) ?? 'Could not add location'));
    }
    logInteraction('location_detect_outcome', { outcome });
    setIsDetecting(false);
  }, [load]);

  const refresh = useCallback(
    async (id: number) => {
      setRefreshingId(id);
      setError(null);
      logInteraction('location_refresh_clicked', { locationId: id });
      try {
        await refreshLocation(id);
        await load();
        logInteraction('location_refreshed', { locationId: id });
      } catch (err) {
        setError(err);
        logInteraction('location_refresh_failed', {
          locationId: id,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      } finally {
        setRefreshingId(null);
      }
    },
    [load],
  );

  const remove = useCallback(
    async (id: number) => {
      setDeletingId(id);
      setError(null);
      logInteraction('location_delete_clicked', { locationId: id });
      try {
        await deleteLocation(id);
        if (selectedId === id) setSelectedId(null);
        await load();
        logInteraction('location_deleted', { locationId: id });
      } catch (err) {
        setError(err);
        logInteraction('location_delete_failed', {
          locationId: id,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      } finally {
        setDeletingId(null);
      }
    },
    [load, selectedId],
  );

  const value: StoreValue = {
    locations,
    selectedId: effectiveSelectedId,
    isAdding,
    isLoading,
    isDetecting,
    refreshingId,
    deletingId,
    error,
    notice,
    select: setSelectedId,
    setAdding: (nextIsAdding) => {
      setIsAdding(nextIsAdding);
      if (nextIsAdding) logInteraction('location_form_opened');
    },
    create,
    detectNearest,
    refresh,
    remove,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function useSelectedLocation(): Location | null {
  const { locations, selectedId } = useStore();
  return locations.find((l) => l.id === selectedId) ?? null;
}
