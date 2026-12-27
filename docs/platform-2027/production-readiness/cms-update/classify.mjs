// Sorts every field the Site CMS update changes into one category, so the update can be reviewed against the
// production content before anyone saves. Reads only local files.
//
//   node classify.mjs <saved-dir> <update-dir> <live-builtin-dir> <out-dir>
//
// <saved-dir>         vfi.saved.json and riga.saved.json: the production export (production-checks/rest-checks.mjs)
// <update-dir>        apply.ts output: <site>.changes.json and <site>.updated.json
// <live-builtin-dir>  /cms/builtin files of the code that is LIVE now (before #39): what the sites show when a field is
//                     left as built. A production value that differs from it was written by an editor.
// <out-dir>           changes-review.md and changes-review.csv
//
// Categories, one per field:
//   navigation  a link, a menu item or a button: where visitors go
//   translation only the Swedish or Latvian text changes; the English is unchanged
//   new         a field production doesn't have yet (empty or missing before)
//   outdated    information that is no longer right: the 2026 season described as still to come, or an unconfirmed
//               date. Includes hand edits that change only a date inside an editor's text.
//   customised  an editor's text or item (it differs from the built-in content the live sites use today) that the
//               update replaces or removes. Each is listed with the reason.
// Hand-edit steps carry their category in actions.json; reset steps are sorted field by field.
// Fields in the sections the update adds are counted separately as new content.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [savedDir, updateDir, liveDir, outDir] = process.argv.slice(2);
if (!outDir) throw new Error('Usage: node classify.mjs <saved-dir> <update-dir> <live-builtin-dir> <out-dir>');
mkdirSync(outDir, { recursive: true });

const get = (obj, path) =>
  path.split(/\.|(?=\[)/).reduce((o, k) => {
    if (o == null) return undefined;
    const m = /^\[(\d+)\]$/.exec(k);
    return m ? o[Number(m[1])] : o[k];
  }, obj);
const LANG = /\.(en|sv|lv)$/;
const NAV = /(^|\.)(href|link|url|target|tab|to)$|(^|\.)links\[|^register\.|^primary\.|^secondary\.|Links/;
const text = (v) => (v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v));
const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
const md = (v) => (String(v).length > 400 ? `${String(v).slice(0, 400)}…` : String(v)).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ') || '*(empty)*';

const NAMES = {
  navigation: 'Navigation and configuration',
  translation: 'Translations',
  customised: 'Existing customised content replaced',
  outdated: 'Outdated information corrected',
  new: 'New content added',
};
const rows = [];
const summary = [];
const out = ['# Site CMS update: every change, by category', '',
  'Made by `classify.mjs` from the production export and the `apply.ts` output. **Customised** means production differs from the built-in content the live sites use today, so an editor wrote it; each such change is listed with the reason it is replaced.', ''];

for (const site of ['vfi', 'riga']) {
  const saved = JSON.parse(readFileSync(join(savedDir, `${site}.saved.json`), 'utf8'));
  const updated = JSON.parse(readFileSync(join(updateDir, `${site}.updated.json`), 'utf8')).content;
  const changes = JSON.parse(readFileSync(join(updateDir, `${site}.changes.json`), 'utf8'));
  const live = JSON.parse(readFileSync(join(liveDir, `${site}.json`), 'utf8'));
  const savedSections = saved.content.sections;
  const counts = Object.fromEntries(Object.keys(NAMES).map((k) => [k, 0]));
  const byLang = {};
  out.push(`## ${site} (saved version ${saved.version})`, '');

  // Sections the update adds: all new content.
  const added = updated.sections.filter((s) => !savedSections.some((x) => x.id === s.id));
  for (const s of added) {
    let n = 0;
    const walk = (v, p) => {
      if (typeof v === 'string') { if (v.trim()) { n++; const l = (LANG.exec(p) || [, 'none'])[1]; byLang[`new section · ${l}`] = (byLang[`new section · ${l}`] || 0) + 1; } }
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k);
    };
    walk(s.data, '');
    out.push(`- Added section **${s.id}**: ${n} text fields (new content).`);
    summary.push({ site, section: s.id, category: 'new', count: n });
  }
  out.push('');

  for (const step of changes) {
    const savedSec = savedSections.find((s) => s.id === step.step);
    const liveSec = live.sections.find((s) => s.id === step.step);
    const changed = new Set(step.changes.map((c) => c.path));
    for (const c of step.changes) {
      const lang = (LANG.exec(c.path) || [, ''])[1];
      const liveVal = liveSec ? text(get(liveSec.data, c.path)) : '';
      const enPath = lang ? c.path.replace(LANG, '.en') : '';
      const missing = (v) => v === '' || v === '—';
      let category;
      if (NAV.test(c.path) && !/\.(label|title|text)\.(en|sv|lv)$/.test(c.path)) category = 'navigation';
      else if (/^(links|programmeLinks|orgLinks)\[|^register\.|^primary\.|^secondary\.|^registerLabel|^registerShort/.test(c.path)) category = 'navigation';
      else if (step.category === 'navigation') category = 'navigation';
      else if (missing(c.before) && c.after !== '—') category = 'new';
      else if (step.kind === 'edit' && step.category === 'outdated') category = 'outdated';
      else if (lang && lang !== 'en' && !changed.has(enPath)) category = 'translation';
      else if ((step.kind === 'edit' && step.category === 'customised') || c.before !== liveVal) category = 'customised';
      else category = 'outdated';
      counts[category]++;
      byLang[`${category} · ${lang || 'none'}`] = (byLang[`${category} · ${lang || 'none'}`] || 0) + 1;
      rows.push({ site, section: step.step, category, field: c.field, path: c.path, lang, before: c.before, after: c.after, live: liveVal, why: step.why ?? '' });
    }
    void savedSec;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  out.push(`**${total} field changes in existing sections:**`, '', '| Category | Fields |', '|---|---|');
  for (const [k, n] of Object.entries(counts)) out.push(`| ${NAMES[k]} | ${n} |`);
  out.push('', '| Section | Navigation | Translations | Customised | Outdated | New |', '|---|---|---|---|---|---|');
  for (const sec of [...new Set(rows.filter((r) => r.site === site).map((r) => r.section))]) {
    const r = rows.filter((x) => x.site === site && x.section === sec);
    out.push(`| ${sec} | ${['navigation', 'translation', 'customised', 'outdated', 'new'].map((k) => r.filter((x) => x.category === k).length).join(' | ')} |`);
  }
  out.push('');
  const cust = rows.filter((r) => r.site === site && r.category === 'customised');
  out.push(`### ${site}: existing customised content replaced (${cust.length} fields)`, '');
  if (!cust.length) out.push('None.', '');
  for (const why of [...new Set(cust.map((r) => `${r.section}\u0000${r.why}`))]) {
    const [section, reason] = why.split('\u0000');
    const group = cust.filter((r) => r.section === section && r.why === reason);
    out.push(`**${section}** (${group.length} fields). Why: ${reason}`, '', '| Field | Production now | After |', '|---|---|---|');
    for (const r of group) out.push(`| ${md(r.field)} | ${md(r.before)} | ${md(r.after)} |`);
    out.push('');
  }
  summary.push({ site, counts, byLang });
}

writeFileSync(join(outDir, 'changes-review.md'), out.join('\n'));
writeFileSync(join(outDir, 'changes-review.csv'),
  ['site,section,category,field,path,production_now,after,live_builtin_today,reason', ...rows.map((r) => [r.site, r.section, NAMES[r.category], r.field, r.path, r.before, r.after, r.live, r.why].map(csv).join(','))].join('\n'));
for (const s of summary) console.log(JSON.stringify(s));
