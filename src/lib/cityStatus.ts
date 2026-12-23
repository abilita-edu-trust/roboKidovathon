// A city's organiser settings that close its forms and its public vote once its season is completed. The database
// enforces them (SkillSkolan migration 20261221100000_fut_inno_close_completed_season); the site reads them only to
// show a closed form or vote as closed, instead of letting a visitor fill it in and get an error. Until that
// migration is applied, fut_inno_city_status does not exist and everything stays open, as before.
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { SiteConfig, SiteLocation } from '../context/SiteContext';
import type { FormId, RegisterPath } from '../pages/register/flow';
import { ideasClosed } from '../content/sections/innohack';

export interface CityStatus {
  /** False only for a city that has not launched: it takes no registrations at all. */
  registrationsOpen: boolean;
  /** registrations.form_type values the city no longer takes, e.g. ['competition', 'build-play'] after its final, and
   *  'idea' once it takes no more public ideas. */
  closedForms: string[];
  /** The public vote on the city's published ideas. */
  ideaVotingOpen: boolean;
}

export const OPEN_CITY: CityStatus = { registrationsOpen: true, closedForms: [], ideaVotingOpen: true };

/** fut_inno_city_status's answer; anything missing or unexpected reads as open (the database still decides). */
export function readCityStatus(data: unknown): CityStatus {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return OPEN_CITY;
  const d = data as Record<string, unknown>;
  return {
    registrationsOpen: d.registrations_open !== false,
    closedForms: Array.isArray(d.closed_forms) ? d.closed_forms.filter((f): f is string => typeof f === 'string') : [],
    ideaVotingOpen: d.idea_voting_open !== false,
  };
}

/** The registrations.form_type a wizard form sends to submit_fut_inno_registration, or 'idea' for the public idea form
 *  (submit_kid_idea). The other forms (Kid and Young InnoHack, volunteers, mentors, partners) have their own database
 *  functions and switches. */
export function formTypeOf(form: FormId | null, path: RegisterPath): string | null {
  switch (form) {
    case 'competition':
      return 'competition';
    case 'buildplay':
      return 'build-play';
    case 'booking':
      return path.activity === 'demo' ? 'demo' : 'workshop';
    case 'association':
      return 'association';
    case 'community':
      return 'community';
    case 'squad':
      return 'hackathon';
    case 'idea':
      return 'idea';
    default:
      return null;
  }
}

/** Whether the database would refuse this form for the city. Ideas close only by the city's list, as in the database. */
export const isFormClosed = (status: CityStatus, formType: string | null): boolean =>
  !!formType &&
  (formType === 'idea' ? status.closedForms.includes('idea') : !status.registrationsOpen || status.closedForms.includes(formType));

/** The city a site's forms and ideas are filed under (vfi and IBK: Västerås); null for the open multi-city intake. */
export const siteCity = (site: SiteConfig): SiteLocation | null => site.location ?? site.formLocation ?? null;

/** Whether a site still takes public ideas: not once its city has closed them, and on the Future InnoHack sites (vfi
 *  and IBK) not after 7 December 2026. Other sites, such as Riga's 2027 season, follow only their own city. */
export const ideasOpenFor = (site: SiteConfig, status: CityStatus, now: number = Date.now()): boolean =>
  !isFormClosed(status, 'idea') && !(site.journey?.futureInnohack && ideasClosed(now));

// One request per city for the whole page; a failed one is asked again next time.
const requests = new Map<string, Promise<CityStatus | null>>();
function fetchCityStatus(country: string, city: string): Promise<CityStatus | null> {
  const key = `${country}/${city}`;
  let request = requests.get(key);
  if (!request) {
    request = (async () => {
      const { data, error } = await supabase.rpc('fut_inno_city_status', { _country_slug: country, _city_slug: city });
      if (error) {
        requests.delete(key);
        return null;
      }
      return readCityStatus(data);
    })();
    requests.set(key, request);
  }
  return request;
}

/** The settings of the city a site's forms are filed under; open while loading, for unlocked sites and on errors. */
export function useCityStatus(location: SiteLocation | null): CityStatus {
  const [status, setStatus] = useState<CityStatus>(OPEN_CITY);
  const country = location?.countrySlug;
  const city = location?.citySlug;
  useEffect(() => {
    if (!country || !city) return;
    let live = true;
    fetchCityStatus(country, city).then((s) => {
      if (live && s) setStatus(s);
    });
    return () => {
      live = false;
    };
  }, [country, city]);
  return status;
}

/** Whether the current site still takes public ideas (see ideasOpenFor). */
export function useIdeasOpen(site: SiteConfig): boolean {
  return ideasOpenFor(site, useCityStatus(siteCity(site)));
}
