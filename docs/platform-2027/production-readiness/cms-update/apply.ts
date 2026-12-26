// Runs the steps in actions.json on a copy of each site's saved Site CMS content, with the Admin Panel's own code
// (SkillSkolan src/lib/siteCmsBuiltin.ts), and writes what each step changes. Nothing is saved anywhere.
//
//   cd <SkillSkolan worktree on fut-inno/site-cms-section-tools>
//   npx vite-node <this folder>/apply.ts <saved-dir> <builtin-dir> <out-dir>
//
// <saved-dir>   vfi.saved.json and riga.saved.json: { content } as stored in fut_inno_site_content (rebuilt from the
//               migrations here; before going live, an export of the production rows).
// <builtin-dir> the website's /cms/builtin files (roboKidovathon fi-2027/vfi-riga public/cms/builtin).
// <out-dir>     <site>.updated.json, <site>.changes.json and <site>.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeChanges, noteJson, normalizeContent, sectionLabel, type SectionNotes, type SiteContent } from '@/lib/siteCms';
import { builtinFor, insertBuiltin, missingBuiltins, parseBuiltin, resetParts, resetSection, type FieldChange } from '@/lib/siteCmsBuiltin';

const here = new URL('.', import.meta.url).pathname;
const [savedDir, builtinDir, outDir] = process.argv.slice(2);
if (!outDir) throw new Error('Usage: apply.ts <saved-dir> <builtin-dir> <out-dir>');

type Step = { add?: string; reset?: string; parts?: string[]; keep?: Record<string, string>; why: string };
const plan = JSON.parse(readFileSync(join(here, 'actions.json'), 'utf8')) as {
  options: { keepMedia: boolean; keepWording: boolean };
  sites: Record<string, Step[]>;
};
// A Markdown table cell: backslashes first, then the column separator, so neither can break the table.
const cell = (v: string) =>
  (v.length > 110 ? `${v.slice(0, 110)}…` : v).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ↵ ') || '*(empty)*';
let problems = 0;

for (const [site, steps] of Object.entries(plan.sites)) {
  const saved = normalizeContent(JSON.parse(readFileSync(join(savedDir, `${site}.saved.json`), 'utf8')).content);
  const builtin = parseBuiltin(JSON.parse(readFileSync(join(builtinDir, `${site}.json`), 'utf8')), site);
  let doc: SiteContent = JSON.parse(JSON.stringify(saved));
  const notes: SectionNotes = {};
  const md: string[] = [`# ${site}: Site CMS update`, '', `Saved content: version ${JSON.parse(readFileSync(join(savedDir, `${site}.saved.json`), 'utf8')).version ?? '?'}. Options: keep images and videos, keep wording where the English is the same.`, ''];
  const all: { step: string; changes: FieldChange[] }[] = [];

  for (const [n, step] of steps.entries()) {
    if (step.add) {
      const b = builtin.find((s) => s.id === step.add);
      if (!b) { md.push(`## ${n + 1}. Add ${step.add}: NOT IN THE WEBSITE'S BUILT-IN CONTENT`, ''); problems++; continue; }
      if (doc.sections.some((s) => s.id === step.add)) { md.push(`## ${n + 1}. Add ${sectionLabel(b)}: already there, nothing to do`, ''); continue; }
      doc = { ...doc, sections: insertBuiltin(doc.sections, builtin, step.add) };
      const at = doc.sections.findIndex((s) => s.id === step.add);
      md.push(`## ${n + 1}. Add “${sectionLabel(b)}”`, '', step.why, '', `In the Site CMS: Sections → “Built-in sections not in the saved content” → **Add** next to it. It goes after “${sectionLabel(doc.sections[at - 1])}”, where the website already shows it, so the website doesn't change until its content is edited.`, '');
      continue;
    }
    const section = doc.sections.find((s) => s.id === step.reset);
    const b = section && builtinFor(section, builtin);
    if (!section || !b) { md.push(`## ${n + 1}. Reset ${step.reset}: NO SUCH SECTION OR NO BUILT-IN CONTENT`, ''); problems++; continue; }
    const parts = resetParts(section, b, plan.options);
    const chosen = new Set((step.parts ?? []).filter((k) => parts.some((p) => p.key === k)));
    const upToDate = (step.parts ?? []).filter((k) => !chosen.has(k));
    const undecided = parts.filter((p) => !chosen.has(p.key) && !(step.keep && p.key in step.keep));
    const next = resetSection(section, b, { ...plan.options, only: chosen });
    const changes = parts.filter((p) => chosen.has(p.key)).flatMap((p) => p.changes);
    const allParts = chosen.size === parts.length;
    // The same words as the Site CMS's reset dialog (SectionTools.tsx).
    const what = allParts ? 'reset to built-in content' : `reset to built-in content (${chosen.size} of ${parts.length} parts)`;
    doc = { ...doc, sections: doc.sections.map((s) => (s.id === section.id ? next : s)) };
    notes[section.id] = { what, json: noteJson(next) };
    all.push({ step: `${section.id}`, changes });
    md.push(`## ${n + 1}. Reset parts of “${sectionLabel(section)}”`, '', step.why, '');
    md.push(`In the Site CMS: open the section → **Reset to built-in…** → leave ticked only: ${parts.filter((p) => chosen.has(p.key)).map((p) => `**${p.label}**`).join(', ') || '(nothing)'}${allParts ? ' (all parts)' : ''}. ${changes.length} fields change.`, '');
    if (step.keep && Object.keys(step.keep).length) {
      md.push('Untick (kept as they are):', '');
      for (const p of parts.filter((x) => step.keep && x.key in step.keep)) md.push(`- ${p.label} (${p.changes.length} differences): ${step.keep[p.key]}`);
      md.push('');
    }
    if (upToDate.length) md.push(`Already up to date: ${upToDate.join(', ')}.`, '');
    if (undecided.length) {
      problems++;
      md.push(`**Not decided (a difference this plan doesn't cover; check before resetting):** ${undecided.map((p) => `${p.label} (${p.key})`).join(', ')}`, '');
    }
    md.push('| Field | Now | After |', '|---|---|---|');
    for (const c of changes.slice(0, 60)) md.push(`| ${cell(c.field)} | ${cell(c.before)} | ${cell(c.after)} |`);
    if (changes.length > 60) md.push(`| … ${changes.length - 60} more in ${site}.changes.json | | |`);
    md.push('');
  }

  const summary = describeChanges(saved, doc, notes);
  md.splice(3, 0, `The change log will read: “${summary}”`, '', `Built-in sections still not in the saved content afterwards: ${missingBuiltins(doc.sections, builtin).map((s) => s.id).join(', ') || 'none'}.`, '');
  writeFileSync(join(outDir, `${site}.updated.json`), JSON.stringify({ site, content: doc }, null, 1));
  writeFileSync(join(outDir, `${site}.changes.json`), JSON.stringify(all, null, 1));
  writeFileSync(join(outDir, `${site}.md`), md.join('\n'));
  console.log(`${site}: ${all.reduce((n, s) => n + s.changes.length, 0)} field changes; log: ${summary}`);
}
if (problems) {
  console.error(`${problems} step(s) need attention (see the .md files)`);
  process.exitCode = 1;
}
