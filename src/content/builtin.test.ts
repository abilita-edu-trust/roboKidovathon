import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILTIN_SITES, builtinDocument, builtinFileText, siteTexts } from './builtin';
import { pick } from './core';
import { KNOWN_SECTION_TYPES } from './registry';
import { CITY_SITES } from '../components/city/citySites';

const dir = join(process.cwd(), 'public', 'cms', 'builtin');
const MEDIA_KEY = /^(image|logo|photo|video|banner)$/i;

/** Every string under an image/logo/photo/video/banner key. */
function mediaValues(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => mediaValues(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (MEDIA_KEY.test(k) && typeof x === 'string' && x) out.push(x);
      else mediaValues(x, out);
    }
  }
  return out;
}

describe('built-in sections for the Site CMS (public/cms/builtin)', () => {
  it.each(BUILTIN_SITES)('%s.json matches the code (run `npm run cms:builtin` after changing section defaults)', (site) => {
    const file = join(dir, `${site}.json`);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, 'utf8')).toBe(builtinFileText(site));
  });

  it.each(BUILTIN_SITES)('%s: the content the database accepts, header first and footer last', (site) => {
    const { sections } = builtinDocument(site);
    const ids = sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(sections[0].type).toBe('header');
    expect(sections[sections.length - 1].type).toBe('footer');
    for (const s of sections) {
      if (s.type === 'people') {
        expect((s as unknown as { title: { en: string } }).title.en.trim()).not.toBe('');
      } else {
        expect(KNOWN_SECTION_TYPES.has(s.type)).toBe(true);
        expect(s.data && typeof s.data === 'object' && !Array.isArray(s.data)).toBe(true);
      }
    }
  });

  it.each(BUILTIN_SITES)('%s: every image and video is a file the website serves', (site) => {
    for (const src of mediaValues(builtinDocument(site).sections)) {
      if (/^https?:/.test(src)) continue;
      expect(src.startsWith('/') && !src.startsWith('/src/'), src).toBe(true);
      expect(existsSync(join(process.cwd(), 'public', decodeURI(src))), src).toBe(true);
    }
  });

  it.each(BUILTIN_SITES)('%s: texts in English and the site\'s own second language only (Swedish, or Latvian on Riga)', (site) => {
    const second = site === 'vfi' ? 'sv' : CITY_SITES[site].site.secondLanguage ?? 'sv';
    const other = second === 'lv' ? 'sv' : 'lv';
    const texts: Record<string, unknown>[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.en === 'string' && (second in o || other in o)) texts.push(o);
        else Object.values(o).forEach(walk);
      }
    };
    walk(builtinDocument(site).sections);
    expect(texts.length).toBeGreaterThan(10);
    for (const t of texts) expect(Object.keys(t).sort()).toEqual(['en', second].sort());
  });

  it('a text renders the same before and after it is written in the site\'s languages', () => {
    const tri = { en: 'Register your school', sv: 'Anmäl din skola', lv: 'Reģistrēt savu skolu' };
    const onlySv = { en: 'Dates to be announced', sv: 'Datum meddelas senare' };
    for (const lang of ['en', 'sv'] as const) expect(pick(siteTexts(tri, 'sv'), lang)).toBe(pick(tri, lang));
    for (const lang of ['en', 'lv'] as const) {
      expect(pick(siteTexts(tri, 'lv'), lang)).toBe(pick(tri, lang));
      expect(pick(siteTexts(onlySv, 'lv') as typeof tri, lang)).toBe(pick(onlySv as typeof tri, lang));
    }
    expect(siteTexts({ label: tri, href: '/register' }, 'sv')).toEqual({ label: { en: tri.en, sv: tri.sv }, href: '/register' });
  });

  it('the Site CMS on another domain may read the files', () => {
    const rules = readFileSync(join(dir, '.htaccess'), 'utf8');
    expect(rules).toMatch(/Header set Access-Control-Allow-Origin "\*"/);
    expect(rules).toMatch(/Header set Cache-Control "no-cache"/);
  });
});
