import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShieldCheck, Car, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../../controllers/useAuth';

const CURRENCY = import.meta.env.VITE_CURRENCY_LABEL || 'PKR';

const PREF_LABELS = {
  women_only: 'Women Only',
  men_only: 'Men Only',
};

export default function RideCard({ ride, onJoin }) {
  const { user } = useAuth();
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState('');

  const isOwnRide = user?.id && ride.driver?.id === user.id;
  const isFull = ride.status === 'full' || ride.seatsAvailable === 0;

  const formatTime = (iso) => {
    if (!iso) return 'TBD';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const handleJoin = async () => {
    if (joining || joined || isOwnRide || isFull) return;
    setJoining(true);
    setJoinError('');
    try {
      await onJoin(ride.id);
      setJoined(true);
    } catch (err) {
      setJoinError(err.message || 'Could not send request');
    } finally {
      setJoining(false);
    }
  };

  const initials =
    ride.driver?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST';

  const hasRating = (ride.driver?.totalRatings || 0) > 0;

  return (
    <article className="bg-white rounded-2xl border border-[#DFDFD6] p-5 flex flex-col justify-between hover:border-[#141413]/40 transition-colors">
      <div>
        {/* Driver Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#141413] text-[#C1F11D] flex items-center justify-center font-bold text-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-[#141413] text-sm truncate">{ride.driver?.name}</h3>
                <ShieldCheck className="w-4 h-4 text-[#0E7C5B] shrink-0" title="Verified university email" />
              </div>
              <div className="flex items-center gap-2 text-xs text-[#52524C] mt-0.5">
                <span className="truncate">{ride.driver?.university || 'Verified Campus'}</span>
                <span>·</span>
                {hasRating ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#141413] num-tabular">
                    <Star className="w-3 h-3 fill-[#141413] text-[#141413]" />
                    {ride.driver.rating.toFixed(1)}
                  </span>
                ) : (
                  <span className="font-medium text-[#52524C]">New</span>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="inline-block bg-[#C1F11D] text-[#141413] font-extrabold text-xs px-3 py-1 rounded-full num-tabular">
              {ride.costShare > 0 ? `${CURRENCY} ${ride.costShare}` : 'Free Split'}
            </span>
          </div>
        </div>

        {/* Route Timeline */}
        <div className="bg-[#F6F6F1] rounded-xl p-3.5 mb-4 space-y-2">
          <div className="flex items-start gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#141413] mt-1.5 shrink-0" />
            <p className="text-sm font-semibold text-[#141413] leading-snug">{ride.origin}</p>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#0E7C5B] mt-1.5 shrink-0" />
            <p className="text-sm font-semibold text-[#141413] leading-snug">{ride.destination}</p>
          </div>
        </div>

        {/* Metadata Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs mb-4">
          <span className="px-2.5 py-1 rounded-lg bg-[#ECECE4] text-[#141413] font-semibold num-tabular">
            {formatDate(ride.departureTime)} · {formatTime(ride.departureTime)}
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg font-semibold num-tabular ${
              isFull ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-[#0E7C5B]'
            }`}
          >
            {isFull ? 'Full' : `${ride.seatsAvailable} of ${ride.totalSeats} seats left`}
          </span>
          {PREF_LABELS[ride.ridePreference] && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">
              {PREF_LABELS[ride.ridePreference]}
            </span>
          )}
        </div>

        {ride.vehicleDescription && (
          <p className="text-xs text-[#52524C] flex items-center gap-1.5 mb-3 truncate">
            <Car className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{ride.vehicleDescription}</span>
          </p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-[#ECECE4]">
        {joinError && (
          <p className="text-xs text-red-600 font-medium mb-2">{joinError}</p>
        )}
        <div className="flex items-center gap-2">
          <Link
            to={`/rides/${ride.id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[#DFDFD6] text-xs font-bold text-[#141413] hover:bg-[#F6F6F1] transition-colors"
          >
            Details
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {!isOwnRide && (
            <button
              type="button"
              onClick={handleJoin}
              disabled={joining || joined || isFull}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                joined
                  ? 'bg-emerald-50 text-[#0E7C5B] border border-emerald-200'
                  : isFull
                  ? 'bg-[#ECECE4] text-[#82827A]'
                  : 'bg-[#141413] hover:bg-[#2A2A27] text-white'
              }`}
            >
              {joining ? (
                'Sending...'
              ) : joined ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Requested
                </>
              ) : isFull ? (
                'Seats Full'
              ) : (
                'Request Seat'
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
