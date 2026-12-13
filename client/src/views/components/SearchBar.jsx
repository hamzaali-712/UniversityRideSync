import { useState } from 'react';
import { MapPin, Calendar, Users, Search, RotateCcw } from 'lucide-react';

export default function SearchBar({ onSearch, initialFilters = {} }) {
  const [origin, setOrigin] = useState(initialFilters.origin || '');
  const [destination, setDestination] = useState(initialFilters.destination || '');
  const [date, setDate] = useState(initialFilters.date || '');
  const [timeOfDay, setTimeOfDay] = useState(initialFilters.timeOfDay || '');
  const [minSeats, setMinSeats] = useState(initialFilters.minSeats || '');
  const [ridePreference, setRidePreference] = useState(initialFilters.ridePreference || 'any');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ origin, destination, date, timeOfDay, minSeats, ridePreference });
  };

  const handleReset = () => {
    setOrigin('');
    setDestination('');
    setDate('');
    setTimeOfDay('');
    setMinSeats('');
    setRidePreference('any');
    onSearch({});
  };

  const hasFilters = origin || destination || date || timeOfDay || minSeats || ridePreference !== 'any';

  return (
    <form
      id="ride-search-form"
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-[#DFDFD6] p-4 sm:p-5 shadow-xs"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label htmlFor="search-origin" className="block text-xs font-semibold text-[#52524C] mb-1.5">
            Pickup Area
          </label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
            <input
              id="search-origin"
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Johar Town"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#DFDFD6] rounded-xl bg-[#F6F6F1] text-[#141413] placeholder-[#82827A] focus:bg-white focus:border-[#141413] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-destination" className="block text-xs font-semibold text-[#52524C] mb-1.5">
            Campus / Drop-off
          </label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0E7C5B]" />
            <input
              id="search-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Main Campus"
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#DFDFD6] rounded-xl bg-[#F6F6F1] text-[#141413] placeholder-[#82827A] focus:bg-white focus:border-[#141413] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-date" className="block text-xs font-semibold text-[#52524C] mb-1.5">
            Date
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
            <input
              id="search-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#DFDFD6] rounded-xl bg-[#F6F6F1] text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-window" className="block text-xs font-semibold text-[#52524C] mb-1.5">
            Time Window
          </label>
          <select
            id="search-window"
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-[#DFDFD6] rounded-xl bg-[#F6F6F1] text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none"
          >
            <option value="">Any time</option>
            <option value="morning">Morning (5am–12pm)</option>
            <option value="afternoon">Afternoon (12pm–5pm)</option>
            <option value="evening">Evening (5pm–12am)</option>
          </select>
        </div>

        <div>
          <label htmlFor="search-seats" className="block text-xs font-semibold text-[#52524C] mb-1.5">
            Seats & Preference
          </label>
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <Users className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#52524C]" />
              <select
                id="search-seats"
                value={minSeats}
                onChange={(e) => setMinSeats(e.target.value)}
                aria-label="Minimum seats"
                className="w-full pl-7 pr-2 py-2.5 text-sm border border-[#DFDFD6] rounded-xl bg-[#F6F6F1] text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
              >
                <option value="">Seats</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
              </select>
            </div>
            <select
              id="search-pref"
              value={ridePreference}
              onChange={(e) => setRidePreference(e.target.value)}
              aria-label="Ride preference"
              className="w-full px-2 py-2.5 text-sm border border-[#DFDFD6] rounded-xl bg-[#F6F6F1] text-[#141413] focus:bg-white focus:border-[#141413] focus:outline-none"
            >
              <option value="any">All</option>
              <option value="women_only">Women</option>
              <option value="men_only">Men</option>
            </select>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <button
            id="search-rides-btn"
            type="submit"
            className="flex-1 flex items-center justify-center gap-2 bg-[#141413] hover:bg-[#2A2A27] text-white font-bold text-sm px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
            Search
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset filters"
              className="p-2.5 rounded-xl border border-[#DFDFD6] text-[#52524C] hover:text-[#141413] hover:bg-[#F6F6F1] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
