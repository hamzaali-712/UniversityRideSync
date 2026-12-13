import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Car, Clock } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import RideHistoryItem from '../components/RideHistoryItem';
import { useMyRides } from '../../controllers/useRides';
import { useAuth } from '../../controllers/useAuth';
import { withdrawRequest } from '../../services/rideService';

const CURRENCY = import.meta.env.VITE_CURRENCY_LABEL || 'PKR';

const STATUS_BADGE = {
  open: 'bg-emerald-50 text-[#0E7C5B] border-emerald-200',
  full: 'bg-amber-50 text-amber-800 border-amber-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  accepted: 'bg-emerald-50 text-[#0E7C5B] border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  withdrawn: 'bg-[#ECECE4] text-[#52524C] border-[#DFDFD6]',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  completed: 'bg-[#ECECE4] text-[#141413] border-[#DFDFD6]',
  closed: 'bg-[#ECECE4] text-[#52524C] border-[#DFDFD6]',
};

export default function MyRidesPage() {
  const { user } = useAuth();
  const { offered, requests, history, loading, error, reload } = useMyRides(user?.id);
  const [tab, setTab] = useState('upcoming');
  const [withdrawingId, setWithdrawingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const activeOffered = offered.filter((r) => ['open', 'full'].includes(r.status));
  const activeRequests = requests.filter(
    (req) => ['pending', 'accepted'].includes(req.status) && req.ride && ['open', 'full'].includes(req.ride.status)
  );

  const nextRide = activeOffered[0] || activeRequests.find((r) => r.status === 'accepted')?.ride || null;

  const handleWithdraw = async (requestId) => {
    setWithdrawingId(requestId);
    setActionError('');
    try {
      await withdrawRequest(requestId);
      await reload();
    } catch (err) {
      setActionError(err.message || 'Could not withdraw request');
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">My Campus Rides</h1>
            <p className="text-sm text-[#52524C] mt-1">
              Manage rides you drive, requests you sent, and completed trip ratings.
            </p>
          </div>
          <Link
            to="/post-ride"
            className="inline-flex items-center justify-center gap-2 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold text-sm px-5 py-2.5 rounded-full border border-[#141413]/15 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Offer a Ride
          </Link>
        </div>

        {/* Next Active Ride Banner */}
        {!loading && nextRide && (
          <div className="bg-[#141413] text-white rounded-3xl p-6 mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#C1F11D] text-[#141413] mb-2">
                <Clock className="w-3 h-3" />
                Next Scheduled Ride
              </span>
              <h2 className="text-xl font-bold">{nextRide.origin} → {nextRide.destination}</h2>
              <p className="text-xs text-white/75 mt-1 num-tabular">
                {new Date(nextRide.departureTime).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · {nextRide.seatsAvailable} seat{nextRide.seatsAvailable !== 1 ? 's' : ''} left
              </p>
            </div>
            <Link
              to={`/rides/${nextRide.id}`}
              className="inline-flex items-center justify-center gap-2 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold text-sm px-5 py-2.5 rounded-full shrink-0"
            >
              Open Coordination
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
          {[
            ['upcoming', `Upcoming (${activeOffered.length + activeRequests.length})`],
            ['requests', `Sent Requests (${requests.length})`],
            ['offered', `Offered by Me (${offered.length})`],
            ['history', `Completed & Ratings (${history.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                tab === key
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#52524C] border-[#DFDFD6] hover:text-[#141413]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(error || actionError) && (
          <div role="alert" className="mb-5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error || actionError}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-[#DFDFD6] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {tab === 'upcoming' && (
              <>
                {activeOffered.length === 0 && activeRequests.length === 0 ? (
                  <EmptyPanel text="No upcoming rides yet. Search the feed or offer seats on your route." />
                ) : (
                  <>
                    {activeOffered.map((ride) => (
                      <RideSummaryRow key={ride.id} ride={ride} roleLabel="Driving" />
                    ))}
                    {activeRequests.map((req) => (
                      <RequestRow
                        key={req.id}
                        req={req}
                        onWithdraw={handleWithdraw}
                        withdrawing={withdrawingId === req.id}
                      />
                    ))}
                  </>
                )}
              </>
            )}

            {tab === 'requests' && (
              <>
                {requests.length === 0 ? (
                  <EmptyPanel text="You have not sent any join requests yet." />
                ) : (
                  requests.map((req) => (
                    <RequestRow
                      key={req.id}
                      req={req}
                      onWithdraw={handleWithdraw}
                      withdrawing={withdrawingId === req.id}
                    />
                  ))
                )}
              </>
            )}

            {tab === 'offered' && (
              <>
                {offered.length === 0 ? (
                  <EmptyPanel text="You have not offered any campus rides yet." />
                ) : (
                  offered.map((ride) => (
                    <RideSummaryRow key={ride.id} ride={ride} roleLabel="Driver" />
                  ))
                )}
              </>
            )}

            {tab === 'history' && (
              <>
                {history.length === 0 ? (
                  <EmptyPanel text="Completed rides will appear here so you can rate peers." />
                ) : (
                  history.map((ride) => (
                    <RideHistoryItem key={ride.id} ride={ride} onRated={reload} />
                  ))
                )}
              </>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function RideSummaryRow({ ride, roleLabel }) {
  return (
    <div className="bg-white rounded-2xl border border-[#DFDFD6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#C1F11D] text-[#141413]">
            {roleLabel}
          </span>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border capitalize ${STATUS_BADGE[ride.status] || STATUS_BADGE.open}`}>
            {ride.status}
          </span>
        </div>
        <h3 className="font-bold text-[#141413] text-base">
          {ride.origin} → {ride.destination}
        </h3>
        <p className="text-xs text-[#52524C] num-tabular">
          {new Date(ride.departureTime).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}{' '}
          · {ride.seatsAvailable}/{ride.totalSeats} seats left ·{' '}
          {ride.costShare > 0 ? `${CURRENCY} ${ride.costShare}` : 'Free Split'}
        </p>
      </div>
      <Link
        to={`/rides/${ride.id}`}
        className="inline-flex items-center justify-center gap-1.5 text-xs font-bold bg-[#141413] text-white px-4 py-2.5 rounded-xl hover:bg-[#2A2A27] self-start sm:self-center"
      >
        Manage Ride
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

function RequestRow({ req, onWithdraw, withdrawing }) {
  if (!req.ride) return null;
  const canWithdraw =
    ['pending', 'accepted'].includes(req.status) &&
    !['completed', 'cancelled'].includes(req.ride.status);

  return (
    <div className="bg-white rounded-2xl border border-[#DFDFD6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#ECECE4] text-[#141413]">
            Passenger Request
          </span>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border capitalize ${STATUS_BADGE[req.status] || STATUS_BADGE.pending}`}>
            {req.status}
          </span>
        </div>
        <h3 className="font-bold text-[#141413] text-base">
          {req.ride.origin} → {req.ride.destination}
        </h3>
        <p className="text-xs text-[#52524C] num-tabular">
          Driver: {req.ride.driver?.name} ·{' '}
          {new Date(req.ride.departureTime).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {canWithdraw && (
          <button
            type="button"
            disabled={withdrawing}
            onClick={() => onWithdraw(req.id)}
            className="text-xs font-bold px-3.5 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
          >
            {withdrawing ? 'Withdrawing...' : 'Withdraw'}
          </button>
        )}
        <Link
          to={`/rides/${req.ride.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold border border-[#DFDFD6] text-[#141413] px-4 py-2 rounded-xl hover:bg-[#F6F6F1]"
        >
          View
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

function EmptyPanel({ text }) {
  return (
    <div className="bg-white rounded-2xl border border-[#DFDFD6] p-10 text-center">
      <Car className="w-8 h-8 text-[#82827A] mx-auto mb-3" />
      <p className="text-sm text-[#52524C]">{text}</p>
    </div>
  );
}
