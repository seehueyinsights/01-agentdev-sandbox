import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { listAreas, logInteraction } from '../api';
import { useStore } from '../state/store';
import type { ForecastArea } from '../types';
import { PlusIcon } from './icons';

export function AddLocationForm() {
  const { isAdding, isDetecting, setAdding, create, detectNearest } = useStore();
  const [areas, setAreas] = useState<ForecastArea[]>([]);
  const [areasError, setAreasError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ForecastArea | null>(null);
  const [highlight, setHighlight] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term ? areas.filter((area) => area.name.toLowerCase().includes(term)) : areas;
  }, [areas, query]);

  useEffect(() => {
    if (!isAdding || areas.length > 0) return;
    let active = true;
    listAreas()
      .then((loaded) => {
        if (active) setAreas(loaded);
      })
      .catch((err: unknown) => {
        if (active) setAreasError(err instanceof Error ? err.message : 'Could not load areas');
      });
    return () => {
      active = false;
    };
  }, [isAdding, areas.length]);

  const reset = () => {
    setQuery('');
    setSelected(null);
    setHighlight(0);
  };

  const cancel = () => {
    reset();
    setAdding(false);
  };

  const choose = (area: ForecastArea) => {
    setSelected(area);
    logInteraction('area_selected', { area: area.name });
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (matches.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((index) => Math.min(index + 1, matches.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const area = matches[Math.min(highlight, matches.length - 1)];
      if (area) choose(area);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await create({ latitude: selected.latitude, longitude: selected.longitude });
      reset();
    } catch {
      // The store holds the error and the sidebar shows it.
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.07] px-3 py-2.5 text-sm font-medium text-white/85 backdrop-blur-xl hover:bg-white/[0.12]"
      >
        <PlusIcon />
        <span>Add Location</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-2.5 rounded-2xl border border-white/15 bg-white/[0.1] p-3 backdrop-blur-xl"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
        Choose an area
      </p>
      <label className="grid gap-1">
        <span className="sr-only">Search areas</span>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(0);
          }}
          onKeyDown={onListKeyDown}
          placeholder={areas.length ? 'Search Singapore areas' : 'Loading areas…'}
          disabled={!areas.length}
          role="combobox"
          aria-expanded="true"
          aria-controls="area-options"
          aria-activedescendant={matches.length ? `area-option-${highlight}` : undefined}
          className="rounded-md border border-white/15 bg-white/10 px-2 py-1.5 text-sm text-white placeholder:text-white/40 disabled:opacity-60"
        />
      </label>
      <ul
        id="area-options"
        role="listbox"
        aria-label="Singapore areas"
        className="max-h-44 overflow-y-auto rounded-md border border-white/10 bg-black/20 text-sm"
      >
        {matches.map((area, index) => (
          <li
            key={area.name}
            id={`area-option-${index}`}
            role="option"
            aria-selected={selected?.name === area.name}
            onMouseEnter={() => setHighlight(index)}
            onClick={() => choose(area)}
            className={`cursor-pointer px-2.5 py-1.5 text-white/85 ${
              index === highlight ? 'bg-white/15' : ''
            } ${selected?.name === area.name ? 'font-semibold text-white' : ''}`}
          >
            {area.name}
          </li>
        ))}
        {areas.length > 0 && matches.length === 0 && (
          <li className="px-2.5 py-1.5 text-white/50">No areas match “{query.trim()}”</li>
        )}
      </ul>
      {areasError && (
        <p className="rounded-md border border-red-300/30 bg-red-500/15 px-2.5 py-1.5 text-xs text-red-100">
          {areasError}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto truncate text-xs text-white/60">
          {selected ? `Selected: ${selected.name}` : 'No area selected'}
        </span>
        <button
          type="button"
          onClick={cancel}
          className="rounded-md px-2.5 py-1.5 text-xs font-medium text-white/70 hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || !selected}
          className="rounded-md bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Adding…' : 'Add'}
        </button>
      </div>
      <div className="flex items-center gap-2 border-t border-white/10 pt-2.5">
        <span className="mr-auto text-xs text-white/60">Or add the area you are in</span>
        <button
          type="button"
          onClick={() => void detectNearest()}
          disabled={isDetecting || submitting}
          className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white/85 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDetecting ? 'Finding your area…' : 'Use my location'}
        </button>
      </div>
    </form>
  );
}
