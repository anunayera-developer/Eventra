import React from 'react';

export default function DashboardShell({
  roleLabel,
  roleColorClass = 'bg-[#F7EBEF] text-[#7C2B3F]',
  title,
  subtitle,
  avatar,
  navItems,
  activeTab,
  onTabChange,
  sidebarFooter,
  headerAction,
  children
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Standardized Sidebar */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-stone-100">
              {avatar ? (
                <div className="w-11 h-11 rounded-2xl bg-[#7C2B3F] text-white p-1 shrink-0 overflow-hidden shadow-sm">
                  <img src={avatar} alt="" className="w-full h-full object-contain rounded-xl" />
                </div>
              ) : null}
              <div className="min-w-0">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${roleColorClass}`}>
                  {roleLabel}
                </span>
                <h2 className="text-sm font-extrabold text-stone-900 truncate font-display">{title}</h2>
                {subtitle && <p className="text-[11px] text-stone-500 truncate">{subtitle}</p>}
              </div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                      active
                        ? 'bg-[#7C2B3F] text-white shadow-md shadow-[#7C2B3F]/20 translate-x-0.5'
                        : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          active ? 'bg-white text-[#7C2B3F]' : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {sidebarFooter && <div className="pt-2 border-t border-stone-100">{sidebarFooter}</div>}
          </div>
        </aside>

        {/* Standardized Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {headerAction && (
            <div className="bg-white rounded-3xl border border-stone-200/80 px-6 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {headerAction}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
