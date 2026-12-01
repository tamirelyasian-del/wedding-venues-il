// "Compare" and "Mine" views.
import { estimateVenueCost, formatILS, type EventInput } from '../../src/shared/calc';
import {
  KASHRUT_LABELS, REGION_LABELS, SPACE_FEATURE_LABELS, TYPE_LABELS, VENUE_FEATURE_LABELS,
} from '../../src/shared/labels';
import { CRITERIA, CRITERION_LABELS, type ScoreBreakdown } from '../../src/shared/scoring';
import type { Kashrut, Region, Venue } from '../../src/shared/types';
import { checkedValues, chips, download, esc } from './dom';
import { PERSONAL_STATUS_LABELS, importPersonal, type PersonalData } from './personal';

interface ViewDeps {
  venues: Map<string, Venue>;
  personal: PersonalData;
  event: EventInput;
  scores: Map<string, ScoreBreakdown>;
  open(id: string): void;
  onChange(rerender?: boolean): void;
  replacePersonal(d: PersonalData): void;
  toast(msg: string): void;
}

const EXTERNAL = { allowed: 'מותר', fee: 'בתשלום', not_allowed: 'לא', unknown: '?' } as const;

export function renderCompare(el: HTMLElement, d: ViewDeps): void {
  const list = d.personal.compare.map((id) => d.venues.get(id)).filter((v): v is Venue => !!v);
  if (!list.length) {
    el.innerHTML = `<div class="page"><h2>השוואה</h2><p class="empty">עדיין לא בחרת מקומות. בכרטיס של מקום לוחצים על "הוספה להשוואה" (עד 4 מקומות).</p></div>`;
    return;
  }
  const est = list.map((v) => estimateVenueCost(v, d.event));
  const rows: Array<[string, (v: Venue, i: number) => string]> = [
    ['סוג', (v) => TYPE_LABELS[v.type]],
    ['מיקום', (v) => `${esc(v.city)} · ${REGION_LABELS[v.region]}`],
    ['קיבולת', (v) => v.spaces.map((s) => `${esc(s.name)}: עד ${s.capacity_max}`).join('<br>') || 'לא ידוע'],
    ['כשרות', (v) => KASHRUT_LABELS[v.kashrut]],
    [`עלות משוערת (${d.event.guests} אורחים)`, (_, i) => (est[i] ? `<strong>${est[i]!.estimate.rough ? '~' : ''}${formatILS(est[i]!.estimate.total)}</strong>` : '—')],
    ['לאורח', (_, i) => (est[i] ? formatILS(est[i]!.estimate.perGuest) : '—')],
    ['הערות למחיר', (_, i) => esc(est[i]?.estimate.notes.join(' · ') ?? '')],
    ['הצעה שקיבלתי', (v) => {
      const q = d.personal.venues[v.id]?.quotes?.at(-1);
      return q ? `${q.price_per_guest ? formatILS(q.price_per_guest) + ' למנה' : ''} ${q.min_guests ? `מינ' ${q.min_guests}` : ''}` : '—';
    }],
    ['שטח פתוח', (v) => (v.spaces.some((s) => s.kind !== 'indoor') ? '✓' : '—')],
    ['שירותים', (v) => esc([...v.features.map((f) => VENUE_FEATURE_LABELS[f]), ...new Set(v.spaces.flatMap((s) => s.features.map((f) => SPACE_FEATURE_LABELS[f])))].join(', '))],
    ['ספקים חיצוניים', (v) => (v.policies?.external_vendors ? EXTERNAL[v.policies.external_vendors] : '?')],
    ['שעת סיום', (v) => esc(v.policies?.end_time ?? '?')],
    ['ציון אישי', (v) => `<span class="score">${d.scores.get(v.id)?.score ?? '—'}</span>`],
    ['סטטוס שלי', (v) => PERSONAL_STATUS_LABELS[d.personal.venues[v.id]?.status ?? 'none']],
  ];
  el.innerHTML = `<div class="page">
    <h2>השוואה</h2>
    <div class="card table-wrap"><table class="compare-table">
      <thead><tr><th></th>${list.map((v) => `<th><button type="button" class="link" data-open="${esc(v.id)}">${esc(v.name)}</button>
        <button type="button" class="icon-btn" data-remove="${esc(v.id)}" aria-label="הסרה">✕</button></th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, f]) => `<tr><th scope="row">${esc(label)}</th>${list.map((v, i) => `<td>${f(v, i)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </div>`;
  el.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((b) => (b.onclick = () => d.open(b.dataset.open!)));
  el.querySelectorAll<HTMLButtonElement>('[data-remove]').forEach(
    (b) =>
      (b.onclick = () => {
        d.personal.compare = d.personal.compare.filter((x) => x !== b.dataset.remove);
        d.onChange(true);
      }),
  );
}

export function renderMine(el: HTMLElement, d: ViewDeps): void {
  const p = d.personal.prefs;
  const tracked = Object.entries(d.personal.venues)
    .filter(([id, n]) => d.venues.has(id) && (n.fav || (n.status && n.status !== 'none') || n.notes || n.quotes?.length))
    .map(([id, n]) => ({ v: d.venues.get(id)!, n }))
    .sort((a, b) => (d.scores.get(b.v.id)?.score ?? 0) - (d.scores.get(a.v.id)?.score ?? 0));

  const desired = [...Object.entries(VENUE_FEATURE_LABELS), ...Object.entries(SPACE_FEATURE_LABELS)];

  el.innerHTML = `<div class="page">
    <section class="card">
      <h2>הרשימה שלי</h2>
      ${tracked.length ? `<div class="table-wrap"><table>
        <thead><tr><th>מקום</th><th>סטטוס</th><th>ציון</th><th>עלות משוערת</th><th>הצעה אחרונה</th><th>הערות</th></tr></thead>
        <tbody>${tracked.map(({ v, n }) => {
          const e = estimateVenueCost(v, d.event);
          const q = n.quotes?.at(-1);
          return `<tr><td>${n.fav ? '★ ' : ''}<button type="button" class="link" data-open="${esc(v.id)}">${esc(v.name)}</button><div class="small">${esc(v.city)}</div></td>
            <td>${PERSONAL_STATUS_LABELS[n.status ?? 'none']}</td>
            <td class="score">${d.scores.get(v.id)?.score ?? '—'}</td>
            <td class="num">${e ? (e.estimate.rough ? '~' : '') + formatILS(e.estimate.total) : '—'}</td>
            <td>${q?.price_per_guest ? formatILS(q.price_per_guest) + ' למנה' : '—'}</td>
            <td class="small">${esc((n.notes ?? '').slice(0, 80))}</td></tr>`;
        }).join('')}</tbody></table></div>` : '<p class="small">כאן יופיעו מקומות שסימנת בכוכב, שנתת להם סטטוס או שכתבת עליהם הערות.</p>'}
    </section>

    <section class="card">
      <h2>מה חשוב לנו</h2>
      <p class="small">המשקלות קובעים את ציון ההתאמה האישי ואת המיון "התאמה אישית". 0 = לא משנה, 5 = קריטי.</p>
      <form id="prefs">
        <div class="weights">
          ${CRITERIA.map((c) => `<label for="w-${c}">${CRITERION_LABELS[c]}</label>
            <input type="range" id="w-${c}" name="w-${c}" min="0" max="5" value="${p.weights[c]}">
            <output>${p.weights[c]}</output>`).join('')}
        </div>
        <div class="btn-row" style="margin-top:14px; align-items:center">
          <label>כשרות נדרשת <select name="kashrutMin">
            <option value="">לא משנה</option>
            ${(['rabbanut', 'mehadrin', 'badatz'] as Kashrut[]).map((k) => `<option value="${k}" ${p.kashrutMin === k ? 'selected' : ''}>${KASHRUT_LABELS[k]}</option>`).join('')}
          </select></label>
          <label class="inline"><input type="checkbox" name="wantOutdoor" ${p.wantOutdoor ? 'checked' : ''}> רוצים שטח פתוח / חופה בחוץ</label>
        </div>
        <fieldset style="border:0;padding:0;margin:14px 0 0"><legend class="small">אזורים מועדפים</legend>
          <div class="chips">${chips<Region>('prefRegions', REGION_LABELS, p.preferredRegions)}</div></fieldset>
        <fieldset style="border:0;padding:0;margin:14px 0 0"><legend class="small">שירותים שחשובים לנו</legend>
          <div class="chips">${desired.map(([k, label]) => `<label class="chip"><input type="checkbox" name="desired" value="${k}" ${p.desiredFeatures.includes(k as never) ? 'checked' : ''}><span>${esc(label)}</span></label>`).join('')}</div></fieldset>
      </form>
    </section>

    <section class="card">
      <h2>שאלות לסיור</h2>
      <p class="small">שאלה בכל שורה. הרשימה מופיעה כצ'קליסט בכרטיס של כל מקום.</p>
      <textarea id="checklist" rows="8" style="width:100%">${esc(d.personal.checklistQuestions.join('\n'))}</textarea>
    </section>

    <section class="card">
      <h2>גיבוי</h2>
      <p class="small">כל מה שבעמוד הזה נשמר רק בדפדפן הזה. אפשר לייצא לקובץ ולייבא במכשיר אחר, או לשלוח לבן או בת הזוג.</p>
      <div class="btn-row">
        <button type="button" class="btn" id="export">ייצוא לקובץ</button>
        <label class="btn secondary">ייבוא מקובץ <input type="file" id="import" accept="application/json" hidden></label>
      </div>
    </section>
  </div>`;

  el.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((b) => (b.onclick = () => d.open(b.dataset.open!)));

  const form = el.querySelector<HTMLFormElement>('#prefs')!;
  form.oninput = () => {
    for (const c of CRITERIA) {
      const input = form.querySelector<HTMLInputElement>(`#w-${c}`)!;
      p.weights[c] = Number(input.value);
      input.nextElementSibling!.textContent = input.value;
    }
    p.kashrutMin = ((form.elements.namedItem('kashrutMin') as HTMLSelectElement).value || null) as Kashrut | null;
    p.wantOutdoor = (form.elements.namedItem('wantOutdoor') as HTMLInputElement).checked;
    p.preferredRegions = checkedValues<Region>(form, 'prefRegions');
    p.desiredFeatures = checkedValues(form, 'desired');
    d.onChange(false);
  };

  el.querySelector<HTMLTextAreaElement>('#checklist')!.onchange = (e) => {
    const lines = (e.target as HTMLTextAreaElement).value.split('\n').map((s) => s.trim()).filter(Boolean);
    d.personal.checklistQuestions = lines;
    d.onChange(false);
  };

  el.querySelector<HTMLButtonElement>('#export')!.onclick = () =>
    download(`wedding-venues-mine-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(d.personal, null, 2));

  el.querySelector<HTMLInputElement>('#import')!.onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      d.replacePersonal(importPersonal(await file.text()));
      d.toast('הנתונים יובאו');
    } catch {
      d.toast('הקובץ לא תקין');
    }
  };
}
