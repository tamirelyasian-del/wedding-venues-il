import './styles.css';
import { estimateVenueCost, formatILS } from '../../src/shared/calc';
import {
  DEFAULT_FILTERS, clampGuests, eventFromFilters, filtersFromQuery, filtersToQuery, venueMatches, type Filters, type SortKey,
} from '../../src/shared/filters';
import {
  DAY_LABELS, KASHRUT_LABELS, KASHRUT_RANK, REGION_LABELS, SEASON_LABELS, SPACE_FEATURE_LABELS, TYPE_LABELS,
  VENUE_FEATURE_LABELS,
} from '../../src/shared/labels';
import { scoreVenues, type ScoreBreakdown } from '../../src/shared/scoring';
import type { Kashrut, Region, SpaceFeature, Venue, VenueDb, VenueFeature, VenueType } from '../../src/shared/types';
import { $, checkedValues, chips, esc } from './dom';
import { createMap, type VenueMap } from './map';
import { PERSONAL_STATUS_LABELS, loadPersonal, savePersonal, type PersonalData } from './personal';
import { renderVenueDialog } from './venue-dialog';
import { renderCompare, renderMine } from './views';

type View = 'explore' | 'compare' | 'mine';

const state = {
  venues: [] as Venue[],
  byId: new Map<string, Venue>(),
  filters: filtersFromQuery(location.search),
  personal: loadPersonal() as PersonalData,
  view: 'explore' as View,
  scores: new Map<string, ScoreBreakdown>(),
  visible: [] as Venue[],
};

let map: VenueMap | null = null;
const dialog = $<HTMLDialogElement>('#venue-dialog');

// ---------- helpers ----------

function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

const event = () => eventFromFilters(state.filters);

function persist() {
  savePersonal(state.personal);
  $('#compare-count').textContent = state.personal.compare.length ? String(state.personal.compare.length) : '';
}

function toggleCompare(id: string): boolean {
  const c = state.personal.compare;
  if (c.includes(id)) state.personal.compare = c.filter((x) => x !== id);
  else if (c.length >= 4) {
    toast('אפשר להשוות עד 4 מקומות');
    return false;
  } else c.push(id);
  persist();
  return state.personal.compare.includes(id);
}

function openVenue(id: string) {
  const v = state.byId.get(id);
  if (!v) return;
  renderVenueDialog(dialog, v, {
    personal: state.personal,
    event: event(),
    score: state.scores.get(id),
    toggleCompare,
    onChange: () => {
      persist();
      renderList();
    },
  });
  if (!dialog.open) dialog.showModal();
}

// ---------- filters form ----------

function buildFilterControls() {
  const f = state.filters;
  const ev = $<HTMLFormElement>('#event');
  (ev.elements.namedItem('day') as HTMLSelectElement).innerHTML = (['weekday', 'friday', 'motzash'] as const)
    .map((d) => `<option value="${d}" ${f.day === d ? 'selected' : ''}>${DAY_LABELS[d]}</option>`).join('');
  (ev.elements.namedItem('season') as HTMLSelectElement).innerHTML = (['off', 'peak', 'holiday'] as const)
    .map((s) => `<option value="${s}" ${f.season === s ? 'selected' : ''}>${SEASON_LABELS[s]}</option>`).join('');
  (ev.elements.namedItem('guests') as HTMLInputElement).value = f.guests ? String(f.guests) : '';

  $('#f-regions').innerHTML = chips<Region>('regions', REGION_LABELS, f.regions);
  $('#f-types').innerHTML = chips<VenueType>('types', TYPE_LABELS, f.types);
  $('#f-features').innerHTML =
    chips<VenueFeature>('venueFeatures', VENUE_FEATURE_LABELS, f.venueFeatures) +
    chips<SpaceFeature>('spaceFeatures', SPACE_FEATURE_LABELS, f.spaceFeatures);
  $('#f-kashrut').innerHTML =
    `<option value="">הכול</option>` +
    (Object.keys(KASHRUT_LABELS) as Kashrut[])
      .filter((k) => KASHRUT_RANK[k] > 0)
      .map((k) => `<option value="${k}" ${f.kashrutMin === k ? 'selected' : ''}>${KASHRUT_LABELS[k]}</option>`).join('');

  const ff = $<HTMLFormElement>('#filters');
  (ff.elements.namedItem('q') as HTMLInputElement).value = f.q;
  (ff.elements.namedItem('maxPerGuest') as HTMLInputElement).value = f.maxPerGuest ? String(f.maxPerGuest) : '';
  (ff.elements.namedItem('budget') as HTMLInputElement).value = f.budget ? String(f.budget) : '';
  (ff.elements.namedItem('onlyPriced') as HTMLInputElement).checked = f.onlyPriced;
  (ff.elements.namedItem('onlyKnownCapacity') as HTMLInputElement).checked = f.onlyKnownCapacity;
  $<HTMLSelectElement>('#sort').value = f.sort;
}

function readFilterControls(): Filters {
  const ev = $<HTMLFormElement>('#event');
  const ff = $<HTMLFormElement>('#filters');
  const num = (form: HTMLFormElement, name: string) => {
    const n = Number((form.elements.namedItem(name) as HTMLInputElement).value);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  return {
    q: (ff.elements.namedItem('q') as HTMLInputElement).value.trim(),
    regions: checkedValues<Region>(ff, 'regions'),
    types: checkedValues<VenueType>(ff, 'types'),
    venueFeatures: checkedValues<VenueFeature>(ff, 'venueFeatures'),
    spaceFeatures: checkedValues<SpaceFeature>(ff, 'spaceFeatures'),
    kashrutMin: ((ff.elements.namedItem('kashrutMin') as HTMLSelectElement).value || null) as Kashrut | null,
    maxPerGuest: num(ff, 'maxPerGuest'),
    budget: num(ff, 'budget'),
    onlyPriced: (ff.elements.namedItem('onlyPriced') as HTMLInputElement).checked,
    onlyKnownCapacity: (ff.elements.namedItem('onlyKnownCapacity') as HTMLInputElement).checked,
    guests: clampGuests(num(ev, 'guests')),
    day: (ev.elements.namedItem('day') as HTMLSelectElement).value as Filters['day'],
    season: (ev.elements.namedItem('season') as HTMLSelectElement).value as Filters['season'],
    sort: $<HTMLSelectElement>('#sort').value as SortKey,
  };
}

function activeFilterCount(f: Filters): number {
  return (
    f.regions.length + f.types.length + f.venueFeatures.length + f.spaceFeatures.length +
    (f.kashrutMin ? 1 : 0) + (f.maxPerGuest ? 1 : 0) + (f.budget ? 1 : 0) + (f.onlyPriced ? 1 : 0) + (f.onlyKnownCapacity ? 1 : 0)
  );
}

// ---------- rendering ----------

function compute() {
  const ev = event();
  state.scores = scoreVenues(state.venues, state.personal.prefs, ev);
  const list = state.venues.filter((v) => venueMatches(v, state.filters));
  const cost = new Map(list.map((v) => [v.id, estimateVenueCost(v, ev)?.estimate.total ?? Infinity]));
  const maxCap = (v: Venue) => Math.max(...v.spaces.map((s) => s.capacity_max));
  const sorters: Record<SortKey, (a: Venue, b: Venue) => number> = {
    score: (a, b) => (state.scores.get(b.id)?.score ?? 0) - (state.scores.get(a.id)?.score ?? 0),
    price: (a, b) => cost.get(a.id)! - cost.get(b.id)!,
    capacity: (a, b) => maxCap(b) - maxCap(a),
    name: (a, b) => a.name.localeCompare(b.name, 'he'),
  };
  state.visible = list.sort(sorters[state.filters.sort]);
}

function renderList() {
  const ev = event();
  const total = state.venues.length;
  $('#result-count').textContent = `${state.visible.length} מתוך ${total} מקומות`;
  $('#active-count').textContent = String(activeFilterCount(state.filters) || '');
  const listEl = $('#list');
  if (!state.visible.length) {
    listEl.innerHTML = `<li class="empty">לא נמצאו מקומות שמתאימים לכל הסינונים. נסו להרחיב את האזור או את התקציב.</li>`;
    return;
  }
  listEl.innerHTML = state.visible
    .map((v) => {
      const e = estimateVenueCost(v, ev)?.estimate;
      const n = state.personal.venues[v.id];
      const caps = v.spaces.map((s) => s.capacity_max);
      const capText = !caps.length
        ? 'קיבולת לא ידועה'
        : caps.length > 1 ? `${v.spaces.length} אולמות · עד ${Math.max(...caps)}` : `עד ${caps[0]} אורחים`;
      const score = state.scores.get(v.id)?.score;
      return `<li class="item" data-id="${esc(v.id)}" tabindex="0">
        <h3>${esc(v.name)}</h3>
        <div class="price">${e ? `<strong>${e.rough ? '~' : ''}${formatILS(e.total)}</strong><small>${formatILS(e.perGuest)} לאורח</small>` : '<small>אין מחיר</small>'}</div>
        <div class="meta">${TYPE_LABELS[v.type]} · ${esc(v.city)} · ${capText}</div>
        <div class="tags">
          ${v.kashrut !== 'unknown' ? `<span class="tag ${KASHRUT_RANK[v.kashrut] > 0 ? 'kosher' : ''}">${KASHRUT_LABELS[v.kashrut]}</span>` : ''}
          ${v.spaces.some((s) => s.kind !== 'indoor') ? '<span class="tag">שטח פתוח</span>' : ''}
          ${n?.status && n.status !== 'none' ? `<span class="tag status">${PERSONAL_STATUS_LABELS[n.status]}</span>` : ''}
          ${score != null ? `<span class="score" title="ציון התאמה אישי">התאמה ${score}</span>` : ''}
          <span style="flex:1"></span>
          <button type="button" class="icon-btn" data-fav="${esc(v.id)}" aria-pressed="${!!n?.fav}" title="מועדף">★</button>
        </div>
      </li>`;
    })
    .join('');
}

function renderAll(fitMap: boolean) {
  compute();
  renderList();
  const favs = new Set(Object.entries(state.personal.venues).filter(([, n]) => n.fav).map(([id]) => id));
  map?.update(state.visible, favs, fitMap);
  const qs = filtersToQuery(state.filters);
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  if (state.view !== 'explore') renderView();
}

function viewDeps() {
  return {
    venues: state.byId,
    personal: state.personal,
    event: event(),
    scores: state.scores,
    open: openVenue,
    toast,
    onChange: (rerender = true) => {
      persist();
      state.scores = scoreVenues(state.venues, state.personal.prefs, event());
      if (rerender) renderView();
    },
    replacePersonal: (d: PersonalData) => {
      state.personal = d;
      persist();
      renderAll(false);
      renderView();
    },
  };
}

function renderView() {
  if (state.view === 'compare') renderCompare($('#view-compare'), viewDeps());
  if (state.view === 'mine') renderMine($('#view-mine'), viewDeps());
}

function setView(v: View) {
  state.view = v;
  document.querySelectorAll<HTMLButtonElement>('.tabs [role="tab"]').forEach((b) =>
    b.setAttribute('aria-selected', String(b.dataset.view === v)),
  );
  for (const name of ['explore', 'compare', 'mine'] as View[]) $(`#view-${name}`).hidden = name !== v;
  if (v === 'explore') {
    compute();
    renderList();
    map?.invalidate();
  } else renderView();
}

// ---------- wiring ----------

function wire() {
  let timer = 0;
  const onFilters = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      state.filters = readFilterControls();
      renderAll(true);
    }, 150);
  };
  $('#event').addEventListener('input', onFilters);
  $('#filters').addEventListener('input', onFilters);
  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  $('#event').addEventListener('submit', (e) => e.preventDefault());
  $('#sort').addEventListener('change', onFilters);
  $('#reset').addEventListener('click', () => {
    state.filters = { ...structuredClone(DEFAULT_FILTERS), guests: state.filters.guests, day: state.filters.day, season: state.filters.season };
    buildFilterControls();
    renderAll(true);
  });
  $('#share').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast('הקישור הועתק, עם כל הסינונים');
    } catch {
      toast(location.href);
    }
  });

  $('#list').addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const fav = target.closest<HTMLElement>('[data-fav]');
    if (fav) {
      const id = fav.dataset.fav!;
      const n = (state.personal.venues[id] ??= {});
      n.fav = !n.fav;
      persist();
      renderAll(false);
      return;
    }
    const item = target.closest<HTMLElement>('.item');
    if (item) {
      map?.focus(item.dataset.id!);
      openVenue(item.dataset.id!);
    }
  });
  $('#list').addEventListener('keydown', (e) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('.item');
    if (item && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openVenue(item.dataset.id!);
    }
  });

  document.querySelectorAll<HTMLButtonElement>('.tabs [role="tab"]').forEach((b) =>
    b.addEventListener('click', () => setView(b.dataset.view as View)),
  );
  $('#toggle-map').addEventListener('click', () => {
    const sec = $('#view-explore');
    const on = sec.classList.toggle('show-map');
    $('#toggle-map').textContent = on ? 'רשימה' : 'מפה';
    map?.invalidate();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // click on backdrop
  });
}

async function init() {
  buildFilterControls();
  wire();
  persist();
  try {
    const res = await fetch('./venues.json', { cache: 'no-cache' });
    const db = (await res.json()) as VenueDb;
    state.venues = db.venues;
    state.byId = new Map(db.venues.map((v) => [v.id, v]));
    $('#updated').textContent = `${db.venues.length} מקומות · עודכן ${new Date(db.updated).toLocaleDateString('he-IL')}`;
  } catch {
    $('#list').innerHTML = '<li class="empty">לא הצלחנו לטעון את המאגר. נסו לרענן.</li>';
    return;
  }
  try {
    map = createMap($('#map'), openVenue);
  } catch {
    $('#map').textContent = 'המפה לא נטענה';
  }
  renderAll(true);
}

init();
