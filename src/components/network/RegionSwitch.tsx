// The region selector of the Future Innovators network: Sweden (vfi.iniac.se) and Riga (riga.iniac.se).
// Shown only on those two sites; IBK, Eskilstuna and Växjö keep their own headers.
import React from 'react';
import { useT } from '../../content/useT';
import { useSite } from '../../context/SiteContext';
import { networkHref, networkSiteOf, REGIONS, type Region } from '../../content/network';

const HOME: Record<Region, string> = { sweden: '/', latvia: '/riga' };

export const RegionSwitch: React.FC<{ dark?: boolean; className?: string }> = ({ dark, className = '' }) => {
  const { t } = useT();
  const here = networkSiteOf(useSite().nav.homeRoute);
  if (!here) return null;
  return (
    <nav
      aria-label="Future Innovators regions"
      data-no-translate="true"
      className={`flex items-center p-0.5 ${dark ? 'bg-black/40 border border-white/20 text-white' : 'bg-slate-100 border border-slate-200 text-[#0A1930]'} ${className}`}
    >
      {(Object.keys(REGIONS) as Region[]).map((r) => {
        const active = REGIONS[r].site === here;
        return (
          <a
            key={r}
            href={networkHref(REGIONS[r].site, HOME[r])}
            aria-current={active ? 'page' : undefined}
            title={t(REGIONS[r].name)}
            data-region={r}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono-code font-bold transition-all ${
              active ? 'bg-[#FFCD00] text-[#0A1930]' : dark ? 'text-white/75 hover:text-white hover:bg-white/10' : 'text-slate-600 hover:text-[#0A1930] hover:bg-slate-200/60'
            }`}
          >
            <span aria-hidden="true">{REGIONS[r].flag}</span>
            <span>{t(REGIONS[r].short)}</span>
          </a>
        );
      })}
    </nav>
  );
};
