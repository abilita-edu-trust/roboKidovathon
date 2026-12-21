// A city's organiser settings that close its forms and its public vote once its season is completed. The database
// enforces them (SkillSkolan migration 20261221100000_fut_inno_close_completed_season); the site reads them only to
// show a closed form or vote as closed, instead of letting a visitor fill it in and get an error. Until that
// migration is applied, fut_inno_city_status does not exist and everything stays open, as before.
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { SiteLocation } from '../context/SiteContext';
import type { FormId, RegisterPath } from '../pages/register/flow';

export interface CityStatus {
  /** False only for a city that has not launched: it takes no registrations at all. */
  registrationsOpen: boolean;
  /** registrations.form_type values the city no longer takes, e.g. ['competition', 'build-play'] after its final. */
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

/** The registrations.form_type a wizard form sends to submit_fut_inno_registration. The other forms (Kid and Young
 *  InnoHack, ideas, volunteers, mentors, partners) have their own database functions and switches. */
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
    default:
      return null;
  }
}

/** Whether the database would refuse this form for the city. */
export const isFormClosed = (status: CityStatus, formType: string | null): boolean =>
  !!formType && (!status.registrationsOpen || status.closedForms.includes(formType));

/** The settings of the city a site's forms are filed under; open while loading, for unlocked sites and on errors. */
export function useCityStatus(location: SiteLocation | null): CityStatus {
  const [status, setStatus] = useState<CityStatus>(OPEN_CITY);
  const country = location?.countrySlug;
  const city = location?.citySlug;
  useEffect(() => {
    if (!country || !city) return;
    let live = true;
    (async () => {
      const { data, error } = await supabase.rpc('fut_inno_city_status', { _country_slug: country, _city_slug: city });
      if (live && !error) setStatus(readCityStatus(data));
    })();
    return () => {
      live = false;
    };
  }, [country, city]);
  return status;
}
