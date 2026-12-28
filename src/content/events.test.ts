import { describe, expect, it } from 'vitest';

(globalThis as unknown as { window: unknown }).window = {
  location: { origin: 'https://vfi.iniac.se', hostname: 'localhost', pathname: '/', search: '', hash: '' },
};
const { DEFAULT_EVENTS, eventsFromSaved, isUpcoming, siteEvents, youtubeId } = await import('./events');
const { pick } = await import('./core');

describe('the CMS event list', () => {
  it('reads the common YouTube address forms and rejects anything else', () => {
    const id = 'dQw4w9WgXcQ';
    for (const url of [
      `https://www.youtube.com/watch?v=${id}`,
      `https://youtube.com/watch?feature=share&v=${id}`,
      `https://youtu.be/${id}?si=abc`,
      `https://www.youtube.com/embed/${id}`,
      `https://www.youtube.com/shorts/${id}`,
      `https://www.youtube.com/live/${id}`,
      `https://www.youtube-nocookie.com/embed/${id}`,
    ])
      expect(youtubeId(url), url).toBe(id);
    for (const url of ['', 'https://vimeo.com/123', 'https://example.com/watch?v=dQw4w9WgXcQ', 'not a link'])
      expect(youtubeId(url), url).toBe('');
  });

  it('keeps the built-in list without saved content', () => {
    expect(eventsFromSaved(undefined)).toBe(DEFAULT_EVENTS);
    expect(eventsFromSaved({})).toBe(DEFAULT_EVENTS);
  });

  it('keeps the Latvian (and Swedish) built-in text of an event the CMS saved in two languages', () => {
    const riga = DEFAULT_EVENTS.find((e) => e.id === 'isr-riga-2027')!;
    const misv = DEFAULT_EVENTS.find((e) => e.id === 'misv-vasteras-2026')!;
    const saved = [
      { ...misv, title: { en: 'Edited title', sv: 'Ändrad titel' } },
      { ...riga, title: { en: 'Riga edited', lv: 'Rīga labota' } },
    ];
    const [a, b] = eventsFromSaved(JSON.parse(JSON.stringify(saved)));
    expect(a.title).toEqual({ en: 'Edited title', sv: 'Ändrad titel', lv: misv.title.lv });
    expect(b.title).toEqual({ en: 'Riga edited', sv: riga.title.sv, lv: 'Rīga labota' });
  });

  it('keeps the built-in Latvian and Swedish button texts of a saved event, matched by address', () => {
    const riga = DEFAULT_EVENTS.find((e) => e.id === 'riga-university-final-2027')!;
    const misv = DEFAULT_EVENTS.find((e) => e.id === 'misv-vasteras-2026')!;
    const saved = [
      { ...misv, links: [{ label: { en: misv.links[0].label.en, sv: 'Se idéerna' }, href: misv.links[0].href }, { label: { en: 'New', sv: 'Ny' }, href: '/new' }] },
      { ...riga, links: [{ label: { en: riga.links[0].label.en, lv: riga.links[0].label.lv }, href: riga.links[0].href }] },
    ];
    const [a, b] = eventsFromSaved(JSON.parse(JSON.stringify(saved)));
    expect(a.links[0].label).toEqual({ en: misv.links[0].label.en, sv: 'Se idéerna', lv: misv.links[0].label.lv });
    expect(a.links[0].label.lv).toBeTruthy();
    expect(a.links[1].label).toEqual({ en: 'New', sv: 'Ny', lv: '' });
    expect(b.links[0].label.sv).toBe('Kontakta oss som universitet');
    expect(b.links[0].label.lv).toBe('Sazināties kā universitātei');
  });

  it('accepts a new event the built-in list does not know, and only shows approved photos and valid videos', () => {
    const [e] = siteEvents(
      eventsFromSaved([
        {
          id: 'orebro-2027',
          status: 'completed',
          region: 'sweden',
          isoDate: '2027-05-04',
          title: { en: 'Örebro final', sv: 'Final i Örebro' },
          city: { en: 'Örebro', sv: 'Örebro' },
          photos: [
            { image: 'https://example.com/a.jpg', approved: true },
            { image: 'https://example.com/b.jpg', approved: false },
            { image: '', approved: true },
          ],
          videos: [{ youtube: 'https://youtu.be/dQw4w9WgXcQ' }, { youtube: 'https://example.com/v' }],
        },
      ]),
    );
    expect(e.id).toBe('orebro-2027');
    expect(e.year).toBe('2027');
    expect(e.place.en).toBe('Örebro, Sweden');
    expect(e.photos.map((p) => p.image)).toEqual(['https://example.com/a.jpg']);
    expect(e.videos).toHaveLength(1);
    expect(isUpcoming(e)).toBe(false);
  });

  it('treats an unknown status as to be announced, and Latvian events as Riga events', () => {
    const [e] = siteEvents(eventsFromSaved([{ id: 'x', status: 'soon', region: 'latvia', title: { en: 'X', sv: '' } }]));
    expect(e.status).toBe('tba');
    expect(e.site).toBe('riga');
    expect(isUpcoming(e)).toBe(true);
  });

  it('shows a new Riga event added in the CMS in Latvian and English', () => {
    const [e] = siteEvents(
      eventsFromSaved([
        {
          id: '',
          status: 'planned',
          region: 'latvia',
          isoDate: '2027-04-10',
          title: { en: 'Daugavpils workshop day', lv: 'Daugavpils darbnīcu diena' },
          city: { en: 'Daugavpils', lv: 'Daugavpils' },
          venue: { en: 'City library', lv: 'Pilsētas bibliotēka' },
          photos: [{ image: 'https://example.com/a.jpg', title: { en: 'Teams', lv: 'Komandas' }, caption: { en: '', lv: '' }, approved: true }],
          videos: [{ title: { en: 'Highlights', lv: 'Spilgtākie brīži' }, youtube: 'https://youtu.be/dQw4w9WgXcQ' }],
        },
      ]),
    );
    expect(e.site).toBe('riga');
    expect(pick(e.title, 'lv')).toBe('Daugavpils darbnīcu diena');
    expect(pick(e.title, 'en')).toBe('Daugavpils workshop day');
    expect(pick(e.venue, 'lv')).toBe('Pilsētas bibliotēka');
    expect(pick(e.photos[0].title, 'lv')).toBe('Komandas');
    expect(pick(e.videos[0].title, 'lv')).toBe('Spilgtākie brīži');
  });

  it('lists undated events last', () => {
    const list = siteEvents(DEFAULT_EVENTS);
    expect(list.at(-1)?.id).toBe('sweden-2027');
    const dated = list.filter((e) => e.isoDate).map((e) => e.isoDate!);
    expect(dated).toEqual([...dated].sort());
  });
});
