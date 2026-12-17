import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Search, Compass, Calendar, MapPin, ArrowRight } from 'lucide-react';
import { resolveBannerUrl, getFallbackBannerUrl } from '../utils/media';

export default function ExploreView() {
  const { events, fests, categories, route, navigateTo } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedClassification, setSelectedClassification] = useState('all'); // 'all' | 'fests' | 'standalone'
  const [selectedFestId, setSelectedFestId] = useState(null);

  useEffect(() => {
    if (route.param) {
      if (route.param.startsWith('cat:')) {
        setSelectedCategory(route.param.replace('cat:', ''));
        setSelectedFestId(null);
        setSearchQuery('');
      } else if (route.param.startsWith('fest:')) {
        setSelectedFestId(Number(route.param.replace('fest:', '')));
        setSelectedCategory('all');
        setSearchQuery('');
      } else {
        setSearchQuery(decodeURIComponent(route.param));
        setSelectedCategory('all');
        setSelectedFestId(null);
      }
    } else {
      setSelectedFestId(null);
    }
  }, [route.param]);

  const activeFest = selectedFestId ? (fests || []).find((f) => Number(f.id) === Number(selectedFestId)) : null;

  const filteredEvents = events.filter((event) => {
    if (event.visibility === 'private' || event.visibility === 'unlisted' || event.status === 'draft') {
      return false;
    }
    if (selectedFestId && Number(event.festId) !== Number(selectedFestId)) {
      return false;
    }
    if (!selectedFestId) {
      if (selectedClassification === 'fests' && !event.festId) return false;
      if (selectedClassification === 'standalone' && event.festId) return false;
    }
    const matchesSearch = 
      event.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.venue.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = 
      selectedCategory === 'all' || 
      event.categorySlug === selectedCategory || 
      event.category.toLowerCase() === selectedCategory.toLowerCase();

    const matchesType = 
      selectedType === 'all' || event.eventType === selectedType;

    return matchesSearch && matchesCategory && matchesType;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          {activeFest ? (
            <>
              <div className="text-xs font-bold text-[#7C2B3F] mb-1">
                Fests &rarr; {activeFest.name}
              </div>
              <h1 className="text-3xl font-extrabold text-stone-900 font-serif">
                {activeFest.name} Events
              </h1>
              <p className="text-stone-500 text-sm mt-1">
                {activeFest.startDate} – {activeFest.endDate} {activeFest.venue ? `• ${activeFest.venue}` : ''}
              </p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold text-stone-900 font-serif">
                Explore Events Directory
              </h1>
              <p className="text-stone-500 text-sm mt-1">
                Discover upcoming campus hackathons, technical symposia, concerts and certified workshops.
              </p>
            </>
          )}
        </div>
        {activeFest && (
          <button
            onClick={() => navigateTo('explore')}
            className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer self-start sm:self-auto"
          >
            Show All Events
          </button>
        )}
      </div>

      {/* Separate Fest Classification Bar */}
      {!activeFest && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Listings' },
              { id: 'fests', label: `Fests (${(fests || []).length})` },
              { id: 'standalone', label: 'Standalone Events' }
            ].map((cls) => (
              <button
                key={cls.id}
                onClick={() => setSelectedClassification(cls.id)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  selectedClassification === cls.id
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                {cls.label}
              </button>
            ))}
          </div>

          {selectedClassification === 'fests' && (fests || []).length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {(fests || []).map((f) => (
                <button
                  key={f.id}
                  onClick={() => navigateTo('explore', `fest:${f.id}`)}
                  className="px-3.5 py-2 rounded-xl bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>{f.name}</span>
                  <span className="text-[10px] text-purple-600">({f.startDate})</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-5 shadow-sm space-y-4">
        
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-4 top-3.5 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by event title, college, campus venue, or topics..."
            className="w-full pl-11 pr-4 py-3 bg-stone-50 rounded-2xl border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white transition-all"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
          
          {/* Categories */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                selectedCategory === 'all' 
                  ? 'bg-[#7C2B3F] text-white' 
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat.slug 
                    ? 'bg-[#7C2B3F] text-white' 
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-stone-400 font-semibold mr-1">Price:</span>
            <button
              onClick={() => setSelectedType('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedType === 'all' ? 'bg-stone-800 text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSelectedType('free')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedType === 'free' ? 'bg-emerald-700 text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              Free
            </button>
            <button
              onClick={() => setSelectedType('paid')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedType === 'paid' ? 'bg-[#7C2B3F] text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              Paid
            </button>
          </div>

        </div>
      </div>

      {/* Events Results Count */}
      <div className="text-xs font-bold text-stone-500 uppercase tracking-wider">
        Showing {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
      </div>

      {/* Events Grid */}
      {filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <div
              key={event.id}
              onClick={() => navigateTo('event', event.id.toString())}
              className="bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:shadow-stone-200/60 transition-all overflow-hidden flex flex-col group cursor-pointer"
            >
              <div className="relative h-48 overflow-hidden bg-stone-100">
                <img
                  src={resolveBannerUrl(event.banner, event.categorySlug || event.category)}
                  alt={event.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getFallbackBannerUrl(event.categorySlug || event.category);
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-bold text-stone-800 shadow-sm">
                    {event.category}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md shadow-sm ${
                    event.eventType === 'free' ? 'bg-emerald-600 text-white' : 'bg-[#7C2B3F] text-white'
                  }`}>
                    {event.eventType === 'free' ? 'Free Admission' : `Rs. ${event.ticketPrice}`}
                  </span>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-stone-900 group-hover:text-[#7C2B3F] transition-colors line-clamp-1 mb-2">
                  {event.name}
                </h3>
                <p className="text-stone-500 text-xs line-clamp-2 leading-relaxed mb-4 flex-1">
                  {event.description}
                </p>

                <div className="space-y-2 text-xs text-stone-600 pt-3 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#7C2B3F]" />
                    <span>{event.date} &bull; {event.startTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-stone-400" />
                    <span className="truncate">{event.venue}</span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-between">
                  <span className="text-[11px] text-stone-500 font-medium">
                    {event.currentParticipants} Registered
                  </span>
                  <span className="text-xs font-bold text-[#7C2B3F] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>View & Register</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200/80 p-12 text-center max-w-md mx-auto">
          <Compass className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <h4 className="text-base font-bold text-stone-800">No events found</h4>
          <p className="text-xs text-stone-500 mt-1 mb-4">
            Try adjusting your search terms or selecting another category filter.
          </p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCategory('all'); setSelectedType('all'); }}
            className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold hover:bg-stone-200"
          >
            Clear All Filters
          </button>
        </div>
      )}

    </div>
  );
}
