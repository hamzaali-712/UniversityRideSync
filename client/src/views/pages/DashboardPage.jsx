import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Plus, Compass } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SearchBar from '../components/SearchBar';
import RideCard from '../components/RideCard';
import { useRides } from '../../controllers/useRides';

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-[#DFDFD6] p-5 animate-pulse space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#ECECE4]" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-28 bg-[#ECECE4] rounded" />
            <div className="h-2.5 w-20 bg-[#F6F6F1] rounded" />
          </div>
        </div>
        <div className="h-6 w-20 bg-[#ECECE4] rounded-full" />
      </div>
      <div className="h-20 bg-[#F6F6F1] rounded-xl" />
      <div className="h-9 bg-[#ECECE4] rounded-xl" />
    </div>
  );
}

const SORT_OPTIONS = [
  { key: 'departure_asc', label: 'Earliest Departure' },
  { key: 'latest', label: 'Recently Posted' },
  { key: 'cost_asc', label: 'Lowest Split' },
];

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilters = useMemo(
    () => ({
      origin: searchParams.get('origin') || '',
      destination: searchParams.get('destination') || '',
    }),
    [searchParams]
  );

  const [activeFilters, setActiveFilters] = useState(initialFilters);
  const [sort, setSort] = useState('departure_asc');
  const [visibleCount, setVisibleCount] = useState(9);

  const { rides, total, loading, error, search, joinRide } = useRides({
    ...initialFilters,
    sort: 'departure_asc',
  });

  const handleSearch = (filters) => {
    setActiveFilters(filters);
    const nextParams = new URLSearchParams();
    if (filters.origin) nextParams.set('origin', filters.origin);
    if (filters.destination) nextParams.set('destination', filters.destination);
    setSearchParams(nextParams);
    setVisibleCount(9);
    search({ ...filters, sort });
  };

  const handleSortChange = (nextSort) => {
    setSort(nextSort);
    setVisibleCount(9);
    search({ ...activeFilters, sort: nextSort });
  };

  const visibleRides = rides.slice(0, visibleCount);

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">
              Campus Ride Feed
            </h1>
            <p className="text-sm text-[#52524C] mt-1">
              Browse verified student commutes or filter by pickup corridor and time window.
            </p>
          </div>
          <Link
            to="/post-ride"
            className="inline-flex items-center justify-center gap-2 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold text-sm px-5 py-2.5 rounded-full border border-[#141413]/15 transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Offer a Ride
          </Link>
        </div>

        <div className="mb-8">
          <SearchBar onSearch={handleSearch} initialFilters={initialFilters} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <p className="text-sm font-semibold text-[#52524C] num-tabular">
            {loading ? 'Searching campus rides...' : `${total} available ride${total !== 1 ? 's' : ''}`}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <SlidersHorizontal className="w-4 h-4 text-[#52524C]" />
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSortChange(opt.key)}
                className={`text-xs font-bold px-3.5 py-2 rounded-full border transition-colors cursor-pointer ${
                  sort === opt.key
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-white text-[#52524C] border-[#DFDFD6] hover:text-[#141413]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-2xl mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : visibleRides.map((ride) => (
                <RideCard key={ride.id} ride={ride} onJoin={joinRide} />
              ))}
        </div>

        {!loading && rides.length === 0 && (
          <div className="bg-white rounded-3xl border border-[#DFDFD6] text-center py-16 px-6 mt-4">
            <div className="w-14 h-14 bg-[#C1F11D] rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#141413]">
              <Compass className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-[#141413] mb-1">No matching campus rides yet</h2>
            <p className="text-sm text-[#52524C] max-w-md mx-auto mb-6">
              Try widening your pickup area or time window, or be the first student on your route to post seats.
            </p>
            <Link
              to="/post-ride"
              className="inline-flex items-center gap-2 bg-[#141413] text-white font-bold text-sm px-5 py-2.5 rounded-full hover:bg-[#2A2A27]"
            >
              <Plus className="w-4 h-4" />
              Post This Route
            </Link>
          </div>
        )}

        {!loading && visibleCount < rides.length && (
          <div className="flex justify-center mt-8">
            <button
              type="button"
              onClick={() => setVisibleCount((v) => v + 6)}
              className="bg-white border border-[#DFDFD6] hover:border-[#141413] text-[#141413] font-bold text-sm px-7 py-3 rounded-full transition-colors cursor-pointer"
            >
              Show More Rides
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
