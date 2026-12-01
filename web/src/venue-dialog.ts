import { estimateSpaceCost, estimateVenueCost, formatILS, type CostEstimate, type EventInput } from '../../src/shared/calc';
import {
  CONFIDENCE_LABELS, DAY_LABELS, KASHRUT_LABELS, REGION_LABELS, SEASON_LABELS, SPACE_FEATURE_LABELS,
  SPACE_KIND_LABELS, STATUS_LABELS, TYPE_LABELS, VENUE_FEATURE_LABELS,
} from '../../src/shared/labels';
import type { ScoreBreakdown } from '../../src/shared/scoring';
import { CRITERIA, CRITERION_LABELS } from '../../src/shared/scoring';
import type { Venue } from '../../src/shared/types';
import { ISSUE_URL } from './config';
import { esc, safeUrl } from './dom';
import { PERSONAL_STATUS_LABELS, notesFor, type PersonalData, type PersonalStatus } from './personal';

const EXTERNAL_LABELS = { allowed: 'מותר', fee: 'מותר בתשלום', not_allowed: 'לא מותר', unknown: 'לא ידוע' } as const;

export interface DialogDeps {
  personal: PersonalData;
  event: EventInput;
  score?: ScoreBreakdown;
  onChange(): void;
  toggleCompare(id: string): boolean;
}

export function renderVenueDialog(dialog: HTMLDialogElement, v: Venue, deps: DialogDeps): void {
  const n = notesFor(deps.personal, v.id);
  const ev = deps.event;
  const inCompare = deps.personal.compare.includes(v.id);
  const wazeUrl = `https://waze.com/ul?ll=${v.lat},${v.lng}&navigate=yes`;
  const issue = `${ISSUE_URL}?title=${encodeURIComponent('תיקון: ' + v.name)}&body=${encodeURIComponent(`מקום: ${v.name} (${v.id})\nמה לא נכון:\n`)}`;

  const spacesRows = v.spaces
    .map((s) => {
      const est = estimateSpaceCost(v, s, ev);
      return `<tr>
        <td>${esc(s.name)}</td>
        <td>${SPACE_KIND_LABELS[s.kind]}</td>
        <td class="num">${s.capacity_min ? `${s.capacity_min}–` : 'עד '}${s.capacity_max}</td>
        <td>${s.features.map((f) => esc(SPACE_FEATURE_LABELS[f])).join(', ') || '—'}</td>
        <td class="num">${est ? `${est.rough ? '~' : ''}${formatILS(est.total)}` : '—'}</td>
      </tr>`;
    })
    .join('');

  const estimates: Array<{ name: string; est: CostEstimate | null }> = v.spaces.length
    ? v.spaces.map((s) => ({ name: s.name, est: estimateSpaceCost(v, s, ev) }))
    : [{ name: v.name, est: estimateVenueCost(v, ev)?.estimate ?? null }];
  const costBlocks = estimates
    .map(({ name, est }) => {
      if (!est) return '';
      return `<div class="cost">
        <div class="small">${esc(name)} · ${ev.guests} אורחים · ${DAY_LABELS[ev.day]} · ${SEASON_LABELS[ev.season]}</div>
        <div class="total">${est.rough ? '~' : ''}${formatILS(est.total)} <span class="small">(${formatILS(est.perGuest)} לאורח)</span></div>
        <ul>
          ${est.lines.map((l) => `<li>${esc(l.label)}: ${formatILS(l.amount)}</li>`).join('')}
          ${est.notes.map((x) => `<li>${esc(x)}</li>`).join('')}
          <li class="${est.confidence === 'low' ? 'conf-low' : ''}">רמת ביטחון: ${CONFIDENCE_LABELS[est.confidence]}</li>
        </ul>
      </div>`;
    })
    .join('');

  const pricing = v.spaces.flatMap((s) =>
    s.pricing.map(
      (r) => `<tr><td>${esc(s.name)}</td><td>${DAY_LABELS[r.day]}</td><td>${SEASON_LABELS[r.season]}</td>
        <td class="num">${formatILS(r.price_per_guest)}</td><td class="num">${r.min_guests ?? '—'}</td>
        <td>${esc((r.includes ?? []).join(', ')) || '—'}</td><td class="small">${esc(r.date)}</td></tr>`,
    ),
  );

  const p = v.policies ?? {};
  const allFeatures = v.features.map((f) => VENUE_FEATURE_LABELS[f]);

  dialog.innerHTML = `<article class="vd">
    <header>
      <div>
        <h2>${esc(v.name)}</h2>
        <div class="sub">${TYPE_LABELS[v.type]} · ${esc(v.city)} · ${REGION_LABELS[v.region]}${v.status !== 'active' ? ` · <strong>${STATUS_LABELS[v.status]}</strong>` : ''}</div>
      </div>
      <div class="btn-row">
        <button type="button" class="icon-btn" data-act="fav" aria-pressed="${!!n.fav}" title="מועדף">★</button>
        <button type="button" class="icon-btn" data-act="close" aria-label="סגירה">✕</button>
      </div>
    </header>

    ${v.description ? `<p>${esc(v.description)}</p>` : ''}

    <div class="links">
      ${v.contact.website ? `<a href="${esc(safeUrl(v.contact.website))}" target="_blank" rel="noopener">אתר</a>` : ''}
      ${v.contact.phone ? `<a href="tel:${esc(v.contact.phone.replace(/[^\d+]/g, ''))}">${esc(v.contact.phone)}</a>` : ''}
      ${v.contact.email ? `<a href="mailto:${esc(v.contact.email)}">${esc(v.contact.email)}</a>` : ''}
      ${v.contact.instagram ? `<a href="${esc(safeUrl(v.contact.instagram))}" target="_blank" rel="noopener">אינסטגרם</a>` : ''}
      ${v.contact.facebook ? `<a href="${esc(safeUrl(v.contact.facebook))}" target="_blank" rel="noopener">פייסבוק</a>` : ''}
      <a href="${wazeUrl}" target="_blank" rel="noopener">ניווט ב-Waze</a>
      <button type="button" class="link" data-act="compare">${inCompare ? 'הסרה מההשוואה' : 'הוספה להשוואה'}</button>
    </div>

    <section>
      <h3>עלות משוערת לאירוע שלכם</h3>
      ${costBlocks || '<p class="small">אין עדיין מידע על מחירים. כדאי לבקש הצעת מחיר.</p>'}
    </section>

    <section>
      <h3>אולמות וגנים במתחם</h3>
      ${v.spaces.length ? `<div class="table-wrap"><table>
        <thead><tr><th>שם</th><th>סוג</th><th>קיבולת</th><th>מאפיינים</th><th>עלות משוערת</th></tr></thead>
        <tbody>${spacesRows}</tbody>
      </table></div>` : '<p class="small">עדיין אין פירוט של האולמות והקיבולת. הסריקה הלילית תשלים את המידע, ואפשר גם לשאול את המקום ישירות.</p>'}
    </section>

    ${pricing.length ? `<section><h3>מחירון ידוע</h3><div class="table-wrap"><table>
      <thead><tr><th>אולם</th><th>יום</th><th>עונה</th><th>למנה</th><th>מינימום</th><th>כולל</th><th>נכון ל-</th></tr></thead>
      <tbody>${pricing.join('')}</tbody></table></div></section>` : ''}

    <section>
      <h3>פרטים</h3>
      <dl class="kv">
        <dt>כתובת</dt><dd>${esc(v.address ?? v.city)}</dd>
        <dt>כשרות</dt><dd>${KASHRUT_LABELS[v.kashrut]}${v.kashrut_cert ? ` · ${esc(v.kashrut_cert)}` : ''}${v.kashrut_notes ? ` · ${esc(v.kashrut_notes)}` : ''}</dd>
        ${p.external_vendors ? `<dt>ספקים חיצוניים</dt><dd>${EXTERNAL_LABELS[p.external_vendors]}${p.external_vendor_fee ? ` · ${esc(p.external_vendor_fee)}` : ''}</dd>` : ''}
        ${p.exclusive_vendors?.length ? `<dt>ספקים בבלעדיות</dt><dd>${esc(p.exclusive_vendors.join(', '))}</dd>` : ''}
        ${p.end_time ? `<dt>שעת סיום</dt><dd>${esc(p.end_time)}</dd>` : ''}
        ${p.motzash_start_winter || p.motzash_start_summer ? `<dt>מוצ"ש</dt><dd>${p.motzash_start_winter ? `חורף מ-${esc(p.motzash_start_winter)} ` : ''}${p.motzash_start_summer ? `קיץ מ-${esc(p.motzash_start_summer)}` : ''}</dd>` : ''}
        <dt>שירותים</dt><dd>${allFeatures.map(esc).join(', ') || 'לא ידוע'}</dd>
        <dt>אמינות המידע</dt><dd>${CONFIDENCE_LABELS[v.confidence]} · אומת לאחרונה ${esc(v.last_verified)}</dd>
      </dl>
    </section>

    ${deps.score ? `<section><h3>ציון התאמה אישי: <span class="score">${deps.score.score}</span></h3>
      <div class="small">${CRITERIA.map((c) => `${CRITERION_LABELS[c]} ${Math.round(deps.score!.parts[c] * 100)}%`).join(' · ')}</div></section>` : ''}

    <section class="personal">
      <h3>המעקב שלי (נשמר רק בדפדפן שלך)</h3>
      <label>סטטוס <select data-act="status">
        ${(Object.keys(PERSONAL_STATUS_LABELS) as PersonalStatus[]).map((k) => `<option value="${k}" ${(n.status ?? 'none') === k ? 'selected' : ''}>${PERSONAL_STATUS_LABELS[k]}</option>`).join('')}
      </select></label>
      <textarea data-act="notes" placeholder="הערות, רשמים מהסיור, שם איש הקשר...">${esc(n.notes ?? '')}</textarea>
      <details>
        <summary>צ'קליסט לסיור (${Object.values(n.checklist ?? {}).filter(Boolean).length}/${deps.personal.checklistQuestions.length})</summary>
        <ul class="checklist">
          ${deps.personal.checklistQuestions.map((q, i) => `<li><label><input type="checkbox" data-check="${i}" ${n.checklist?.[q] ? 'checked' : ''}> ${esc(q)}</label></li>`).join('')}
        </ul>
      </details>
      <details>
        <summary>הצעות מחיר שקיבלתי (${n.quotes?.length ?? 0})</summary>
        ${(n.quotes ?? []).map((q) => `<div class="small">${esc(q.date)}: ${q.price_per_guest ? formatILS(q.price_per_guest) + ' למנה' : ''} ${q.min_guests ? `· מינימום ${q.min_guests}` : ''} ${q.available_dates ? `· פנוי: ${esc(q.available_dates)}` : ''} ${q.notes ? `· ${esc(q.notes)}` : ''}</div>`).join('')}
        <form data-act="quote" class="btn-row" style="margin-top:8px">
          <input name="price" type="number" placeholder="₪ למנה" style="width:9ch">
          <input name="min" type="number" placeholder="מינימום" style="width:9ch">
          <input name="dates" placeholder="תאריכים פנויים" style="flex:1">
          <input name="notes" placeholder="הערות" style="flex:1">
          <button class="btn secondary">הוספה</button>
        </form>
      </details>
    </section>

    <section class="small">
      מקורות: ${v.sources.map((s) => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ')}
      · <a href="${esc(issue)}" target="_blank" rel="noopener">דיווח על טעות</a>
    </section>
  </article>`;

  const q = <T extends Element>(s: string) => dialog.querySelector<T>(s)!;
  q<HTMLButtonElement>('[data-act="close"]').onclick = () => dialog.close();
  q<HTMLButtonElement>('[data-act="fav"]').onclick = (e) => {
    n.fav = !n.fav;
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(n.fav));
    deps.onChange();
  };
  q<HTMLButtonElement>('[data-act="compare"]').onclick = (e) => {
    const on = deps.toggleCompare(v.id);
    (e.currentTarget as HTMLElement).textContent = on ? 'הסרה מההשוואה' : 'הוספה להשוואה';
  };
  q<HTMLSelectElement>('[data-act="status"]').onchange = (e) => {
    n.status = (e.target as HTMLSelectElement).value as PersonalStatus;
    deps.onChange();
  };
  q<HTMLTextAreaElement>('[data-act="notes"]').oninput = (e) => {
    n.notes = (e.target as HTMLTextAreaElement).value;
    deps.onChange();
  };
  dialog.querySelectorAll<HTMLInputElement>('[data-check]').forEach((box) => {
    box.onchange = () => {
      const question = deps.personal.checklistQuestions[Number(box.dataset.check)];
      n.checklist = { ...n.checklist, [question]: box.checked };
      deps.onChange();
    };
  });
  q<HTMLFormElement>('[data-act="quote"]').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const num = (k: string) => (fd.get(k) ? Number(fd.get(k)) : undefined);
    n.quotes = [
      ...(n.quotes ?? []),
      {
        date: new Date().toISOString().slice(0, 10),
        price_per_guest: num('price'),
        min_guests: num('min'),
        available_dates: String(fd.get('dates') ?? '') || undefined,
        notes: String(fd.get('notes') ?? '') || undefined,
      },
    ];
    deps.onChange();
    renderVenueDialog(dialog, v, deps);
  };
}
