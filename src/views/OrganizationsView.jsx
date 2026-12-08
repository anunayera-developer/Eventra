import React from 'react';
import { useApp } from '../context/AppContext';
import { Building2, MapPin, Mail, Phone, ExternalLink, ShieldCheck } from 'lucide-react';

export default function OrganizationsView() {
  const { organizations, events, navigateTo } = useApp();
  const approvedOrganizations = organizations.filter((org) => org.status === 'approved');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold text-stone-900 font-serif">
          Registered Organizations
        </h1>
        <p className="text-stone-500 text-sm mt-1">
          Explore independent collegiate councils, student chapters, and verified organizers on Eventra.
        </p>
      </div>

      {approvedOrganizations.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-12 text-center text-sm text-stone-500">
          No approved organizations are currently listed.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {approvedOrganizations.map((org) => {
            const orgEvents = events.filter((e) => e.organizationId === org.id);
            return (
              <div key={org.id} className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-stone-100 border border-stone-200 p-1 flex items-center justify-center shrink-0">
                      <img src={org.logo} alt={org.name} className="w-full h-full object-contain rounded-xl" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-stone-900">{org.name}</h3>
                      <span className="text-xs text-stone-500">{org.institutionName}</span>
                    </div>
                  </div>

                  <p className="text-stone-600 text-xs leading-relaxed mb-4">
                    {org.description}
                  </p>

                  <div className="space-y-1.5 text-xs text-stone-500 mb-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-stone-400" />
                      <span className="truncate">{org.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-stone-400" />
                      <span>{org.email}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#7C2B3F]">
                    {orgEvents.length} {orgEvents.length === 1 ? 'Event' : 'Events'} Active
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-emerald-100 text-emerald-800">
                    Approved Host
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
