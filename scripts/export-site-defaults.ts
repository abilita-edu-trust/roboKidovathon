// Writes each site's built-in home sections to public/cms/builtin/<site>.json, which the build copies to the
// website. The Site CMS (INIAC Admin Panel) reads them to add a built-in section the saved content lacks, or to
// reset one section to its built-in content. Run after changing any section defaults:
//
//   npm run cms:builtin
//
// src/content/builtin.test.ts fails when the files are out of date.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILTIN_SITES, builtinFileText } from '../src/content/builtin';

const dir = join(process.cwd(), 'public', 'cms', 'builtin');
mkdirSync(dir, { recursive: true });
for (const site of BUILTIN_SITES) writeFileSync(join(dir, `${site}.json`), builtinFileText(site));
console.log(`wrote ${BUILTIN_SITES.map((s) => `${s}.json`).join(', ')} to public/cms/builtin`);
