// Step 1 on a local, non-production copy of the database: the full migration history replayed in PGlite.
// Runs the real files: the migration, the season SQL and the rollback. Calls the public functions as a visitor (anon).
// Usage: node test_step1.mjs <SkillSkolan repo>
import { build } from './chain.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = process.argv[2];
const MIGRATION = '20261221100000_fut_inno_close_completed_season.sql';
const migration = readFileSync(join(repo, 'supabase/migrations', MIGRATION), 'utf8');
const season = readFileSync(join(repo, 'supabase/manual/fut_inno_close_2026_season.sql'), 'utf8');
const rollback = readFileSync(join(repo, 'supabase/manual/fut_inno_close_completed_season_rollback.sql'), 'utf8');

const db = await build(join(repo, 'supabase/migrations'), MIGRATION);
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`);
  if (!ok) failed++;
};
const rows = async (sql, params) => (await db.query(sql, params)).rows;
const asOwner = () => db.exec('RESET ROLE');
const asVisitor = () => db.exec(`RESET ROLE; SELECT set_config('request.jwt.claims', '{"role":"anon"}', false); SET ROLE anon;`);

// Calls fn(...) as a visitor; returns { ok, message, hint }.
async function call(fn, ...args) {
  await asVisitor();
  try {
    const ph = args.map((_, i) => `$${i + 1}`).join(', ');
    const r = await db.query(`SELECT public.${fn}(${ph}) AS r`, args);
    return { ok: true, value: r.rows[0].r };
  } catch (e) {
    return { ok: false, message: e.message, hint: e.hint };
  } finally {
    await asOwner();
  }
}
let mail = 0; // the public forms are rate-limited per email address
const reg = (form_type, city_slug, country_slug = 'sweden') => call('submit_fut_inno_registration', JSON.stringify({
  registration_type: 'school', form_type, school_name: 'Test School', contact_name: 'Test Person',
  email: `test${++mail}@example.com`, phone: '0700000000', consent_agreed: true,
  ...(city_slug ? { city_slug, country_slug } : {}),
}));
const idea = (city_slug, country_slug = 'sweden') => call('submit_kid_idea', JSON.stringify({
  track: 'kid', school_name: 'Test School', idea_title: 'Test idea', idea_description: 'Plain description',
  student_name: 'A', contact_email: `test${++mail}@example.com`, consent_agreed: true, gdpr_agreed: true,
  city_slug, country_slug, language: 'en',
}));
const wsPayload = (email) => JSON.stringify({ kind: 'general', name: 'Test Person', email, phone: '0700000000',
  adults: '2', children: '1', consent: { privacy: true }, language: 'en' });
const token = (n) => `test-voter-token-${n}-0123456789`;

const DEFS = ['public.submit_fut_inno_registration(jsonb)', 'public.submit_kid_idea(jsonb)', 'public.vote_for_idea(uuid,text)', 'public.fut_inno_public_ideas()'];
const snapshot = async () => {
  const out = {};
  for (const f of DEFS) {
    const r = await rows(`SELECT pg_get_functiondef(p.oid) d, p.proacl::text acl FROM pg_proc p WHERE p.oid = $1::regprocedure`, [f]);
    out[f] = r[0] ? r[0].d + '\nACL ' + r[0].acl : null;
  }
  out.status = (await rows(`SELECT count(*)::int n FROM pg_proc WHERE proname = 'fut_inno_city_status'`))[0].n;
  out.columns = (await rows(`SELECT string_agg(column_name, ',' ORDER BY column_name) c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'fut_inno_cities'`))[0].c;
  return out;
};
const counts = async () => (await rows(`SELECT
  (SELECT count(*) FROM public.registrations)::int AS registrations,
  (SELECT count(*) FROM public.idea_submissions)::int AS ideas,
  (SELECT count(*) FROM public.idea_votes)::int AS votes,
  (SELECT coalesce(sum(votes_count), 0) FROM public.idea_submissions)::int AS vote_totals`))[0];

// ── Seed, as during the season: switches on, one published idea in Västerås and one in Riga ──
const seeded = [];
for (const [city, country] of [['vasteras', 'sweden'], ['riga', 'latvia']]) {
  const r = await idea(city, country);
  check(`seed: an idea from ${city} is accepted before the migration`, r.ok, r.message);
  const id = (await rows(`SELECT id FROM public.idea_submissions WHERE city_slug = $1 ORDER BY created_at DESC LIMIT 1`, [city]))[0].id;
  await db.query(`UPDATE public.idea_submissions SET status = 'approved', published_at = now(), public_title = $2, public_solution = 'A solution' WHERE id = $1`, [id, `Idea ${city}`]);
  seeded.push({ city, id });
}
await db.exec(`SET session_replication_role = replica;
  UPDATE public.fut_inno_innohack_settings SET kid_registration_open = true, young_registration_open = true WHERE id = 1;
  UPDATE public.fut_inno_winter_splash_settings SET registration_open = true WHERE id = 1;
  SET session_replication_role = origin;`);
const before = await snapshot();

// ── 1. The migration, twice ──
await db.exec(migration);
const migrated = await snapshot();
check('migration applies', migrated.status === 1 && migrated.columns.includes('registration_closed_forms'));
check('the three functions are patched', ['public.submit_fut_inno_registration(jsonb)', 'public.submit_kid_idea(jsonb)', 'public.vote_for_idea(uuid,text)']
  .every((f) => migrated[f] !== before[f]));
await db.exec(migration);
const again = await snapshot();
check('applying the migration again changes nothing', JSON.stringify(again) === JSON.stringify(migrated));

// ── 2. On its own the migration closes nothing ──
for (const f of ['competition', 'build-play', 'hackathon', 'workshop']) {
  const r = await reg(f, 'vasteras');
  check(`after migration only: ${f} in Västerås still accepted`, r.ok, r.message);
}
check('after migration only: an idea is still accepted', (await idea('vasteras')).ok);
check('after migration only: a vote is still accepted', (await call('vote_for_idea', seeded[0].id, token(1))).ok);
const st0 = (await call('fut_inno_city_status', 'sweden', 'vasteras')).value;
check('city status reads open', st0.registrations_open === true && st0.idea_voting_open === true && st0.closed_forms.length === 0, JSON.stringify(st0));

// ── 3. The season SQL ──
const c0 = await counts();
await db.exec(season);
const c1 = await counts();
check('season SQL changes no registration, idea or vote', JSON.stringify(c0) === JSON.stringify(c1), JSON.stringify(c1));
const changed = await rows(`SELECT ci.slug, ci.idea_voting_open, ci.registration_closed_forms FROM public.fut_inno_cities ci
  WHERE NOT ci.idea_voting_open OR cardinality(ci.registration_closed_forms) > 0 ORDER BY 1`);
check('season SQL closes exactly Eskilstuna, Västerås and Växjö', changed.map((r) => r.slug).join(',') === 'eskilstuna,vasteras,vaxjo', JSON.stringify(changed));
const sw = (await rows(`SELECT kid_registration_open k, young_registration_open y, (SELECT registration_open FROM public.fut_inno_winter_splash_settings) w FROM public.fut_inno_innohack_settings`))[0];
check('season SQL turns off the Kid, Young and Winter Splash switches', !sw.k && !sw.y && !sw.w, JSON.stringify(sw));

// ── 4. Refused by the database (as a visitor calling the functions directly) ──
const refused = async (name, r, msg) => check(`refused: ${name}`, !r.ok && (!msg || r.message.includes(msg)), r.ok ? 'accepted' : `${r.message} / hint ${r.hint}`);
const accepted = async (name, r) => check(`accepted: ${name}`, r.ok, r.message);
for (const f of ['competition', 'build-play', 'hackathon']) await refused(`${f} in Västerås`, await reg(f, 'vasteras'), 'This registration has closed');
await refused('competition with no city (IBK, files under Västerås)', await reg('competition', null), 'This registration has closed');
for (const f of ['competition', 'build-play']) await refused(`${f} in Eskilstuna`, await reg(f, 'eskilstuna'), 'This registration has closed');
for (const f of ['hackathon', 'competition']) await refused(`${f} in Växjö`, await reg(f, 'vaxjo'), 'This registration has closed');
const hinted = await reg('competition', 'vasteras');
check('the refusal carries HINT closed', hinted.hint === 'closed', hinted.hint);
await refused('a new idea in Västerås', await idea('vasteras'), 'Idea submissions have closed');
await refused('a new idea in Växjö', await idea('vaxjo'), 'Idea submissions have closed');
await refused('a vote on a Västerås idea', await call('vote_for_idea', seeded[0].id, token(2)), 'Voting has closed');
await refused('Kid InnoHack registration', await call('submit_fut_inno_kid_innohack', JSON.stringify({ kind: 'participation' })), 'not open');
// Young InnoHack checks the form before the switch; the switch is read by fut_inno_young_is_open (with two published
// challenges), which submit_fut_inno_young_registration calls before saving anything.
const youngOpen = (await rows(`SELECT public.fut_inno_young_is_open(id) o FROM public.fut_inno_cities WHERE slug = 'vasteras'`))[0].o;
check('refused: Young InnoHack registration (fut_inno_young_is_open is false)', youngOpen === false);
await refused('Winter Splash (public)', await call('submit_ibk_winter_splash', wsPayload('someone@example.com')));
await refused('Winter Splash (the organisers\' test address)', await call('submit_ibk_winter_splash', wsPayload('vfi@iniac.se')), 'This registration has closed');

// ── 5. Still open ──
for (const f of ['workshop', 'demo', 'community', 'association']) await accepted(`${f} in Västerås`, await reg(f, 'vasteras'));
await accepted('workshop in Eskilstuna', await reg('workshop', 'eskilstuna'));
for (const f of ['competition', 'hackathon', 'workshop']) await accepted(`${f} in Riga`, await reg(f, 'riga', 'latvia'));
await accepted('a new idea in Riga', await idea('riga', 'latvia'));
await accepted('a vote on a Riga idea', await call('vote_for_idea', seeded[1].id, token(3)));

// ── 6. What the sites read ──
const pub = (await call('fut_inno_public_ideas')).ok ? (await rows(`SELECT * FROM public.fut_inno_public_ideas()`)) : [];
const pv = Object.fromEntries(pub.map((p) => [p.city_slug, p]));
check('public ideas: both still listed, Västerås closed, Riga open', pv.vasteras?.voting_open === false && pv.riga?.voting_open === true, JSON.stringify(pub.map((p) => [p.city_slug, p.voting_open, p.votes_count])));
check('public ideas: final votes kept', pv.vasteras?.votes_count === 1, String(pv.vasteras?.votes_count));
const stV = (await call('fut_inno_city_status', 'sweden', 'vasteras')).value;
const stR = (await call('fut_inno_city_status', 'latvia', 'riga')).value;
check('city status: Västerås closed', stV.idea_voting_open === false && stV.closed_forms.includes('competition') && stV.closed_forms.includes('idea'), JSON.stringify(stV));
check('city status: Riga open', stR.idea_voting_open === true && stR.closed_forms.length === 0, JSON.stringify(stR));
check('city status: an unknown city gives nothing', (await call('fut_inno_city_status', 'sweden', 'nowhere')).value === null);

// ── 7. Rollback ──
const c2 = await counts();
await db.exec(rollback);
const rolled = await snapshot();
for (const f of DEFS) check(`rollback restores ${f} exactly (definition and permissions)`, rolled[f] === before[f]);
check('rollback removes the status function and both settings', rolled.status === 0 && rolled.columns === before.columns);
check('rollback changes no registration, idea or vote', JSON.stringify(await counts()) === JSON.stringify(c2));
await accepted('after rollback: competition in Västerås', await reg('competition', 'vasteras'));
await accepted('after rollback: a vote on the Västerås idea', await call('vote_for_idea', seeded[0].id, token(4)));

// ── 8. And the migration applies again after a rollback ──
await db.exec(migration);
check('migration applies again after the rollback', JSON.stringify(await snapshot()) === JSON.stringify(migrated));

await db.close();
console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
