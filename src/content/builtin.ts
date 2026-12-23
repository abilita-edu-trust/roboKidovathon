// Each site's built-in home sections, as the Site CMS (INIAC Admin Panel) reads them from /cms/builtin/<site>.json.
// They are what the site shows for a section its saved content lacks, and what the Site CMS's "Add built-in section"
// and "Reset section to built-in content" put in the saved content. `npm run cms:builtin` writes the files;
// builtin.test.ts fails when they no longer match this code.
import { VFI_SITE } from '../context/SiteContext';
import { CITY_SITES } from '../components/city/citySites';
import { defaultSections, type SectionEnv } from './registry';
import type { SectionDoc } from './document';
import { translateWhole } from '../translations';

/** vfi and every city site (the Site CMS's site keys). */
export const BUILTIN_SITES: string[] = ['vfi', ...Object.keys(CITY_SITES)];

export interface BuiltinDocument {
  site: string;
  /** In the order the site shows them when nothing is saved. */
  sections: SectionDoc[];
}

const noop = () => undefined;

/** The same environment App.tsx gives the sections (the navigation callbacks don't change the content). */
function envFor(site: string): SectionEnv {
  const city = site === 'vfi' ? undefined : CITY_SITES[site];
  if (site !== 'vfi' && !city) throw new Error(`Unknown site ${site}`);
  return {
    siteKey: city ? city.route : 'vfi',
    config: city ? city.site : VFI_SITE,
    city,
    navigate: noop,
    register: noop,
    ideas: noop,
    go: noop,
    selectPartner: noop,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const TEXT_KEYS = new Set(['en', 'sv', 'lv']);
const isText = (v: Record<string, unknown>) =>
  typeof v.en === 'string' && Object.entries(v).every(([k, x]) => TEXT_KEYS.has(k) && typeof x === 'string');

/**
 * Every text in English and the site's own second language, the shape its saved content has and the Site CMS
 * edits: Swedish on vfi, Latvian on Riga. A Latvian text the code leaves to the translation table is written
 * out, so the editor shows it; the site renders each text exactly as before (pick() in content/core.ts).
 */
export function siteTexts<T>(value: T, second: 'sv' | 'lv'): T {
  if (Array.isArray(value)) return value.map((v) => siteTexts(v, second)) as T;
  if (!isObj(value)) return value;
  if (isText(value)) {
    const en = value.en as string;
    const text = second === 'lv' ? (value.lv as string) || translateWhole('lv', en) || '' : (value.sv as string | undefined) ?? '';
    return { en, [second]: text } as T;
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, siteTexts(v, second)])) as T;
}

/** A site's built-in sections as plain JSON (what the file holds). */
export function builtinDocument(site: string): BuiltinDocument {
  const env = envFor(site);
  const sections = siteTexts(JSON.parse(JSON.stringify(defaultSections(env))) as SectionDoc[], env.config.secondLanguage ?? 'sv');
  return { site, sections };
}

/** The file's contents: stable formatting, so a change in the built-in content shows as a readable diff. */
export const builtinFileText = (site: string): string => `${JSON.stringify(builtinDocument(site), null, 1)}\n`;
