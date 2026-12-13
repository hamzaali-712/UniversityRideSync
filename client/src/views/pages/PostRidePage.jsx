import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, Users, Car, ShieldCheck, Send } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useCreateRide } from '../../controllers/useRides';
import { useAuth } from '../../controllers/useAuth';

const CURRENCY = import.meta.env.VITE_CURRENCY_LABEL || 'PKR';

export default function PostRidePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { postRide, loading, error, success } = useCreateRide();

  const [form, setForm] = useState({
    origin: '',
    destination: '',
    departureTime: '',
    totalSeats: '3',
    costShare: '0',
    ridePreference: 'any',
    vehicleDescription: user?.vehicleDescription || '',
    notes: '',
  });

  const update = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const created = await postRide({
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        departureTime: form.departureTime,
        totalSeats: Number(form.totalSeats),
        costShare: Number(form.costShare || 0),
        ridePreference: form.ridePreference,
        vehicleDescription: form.vehicleDescription.trim(),
        notes: form.notes.trim(),
      });
      setTimeout(() => navigate(`/rides/${created.id}`), 900);
    } catch {
      // Displayed via hook error
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 py-10 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-[#141413]">Offer Empty Seats</h1>
            <p className="text-sm text-[#52524C] mt-1">
              Share your commute with verified university peers and split fuel fairly.
            </p>
          </div>

          {success && (
            <div className="mb-6 bg-emerald-50 border border-emerald-200 text-[#0E7C5B] px-5 py-4 rounded-2xl flex items-center gap-3 text-sm font-semibold">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              Ride published! Opening your ride coordination page...
            </div>
          )}

          <div className="bg-white rounded-3xl border border-[#DFDFD6] p-6 sm:p-8 shadow-xs">
            <form id="post-ride-form" onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="post-origin" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                  Pickup Area / Landmark
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                  <input
                    id="post-origin"
                    type="text"
                    required
                    minLength={3}
                    value={form.origin}
                    onChange={update('origin')}
                    placeholder="e.g. Johar Town Block G4"
                    className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="post-destination" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                  Campus Gate / Destination
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0E7C5B]" />
                  <input
                    id="post-destination"
                    type="text"
                    required
                    minLength={3}
                    value={form.destination}
                    onChange={update('destination')}
                    placeholder="e.g. UET Main Campus Gate 1"
                    className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="post-departure" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    Departure Date &amp; Time
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="post-departure"
                      type="datetime-local"
                      required
                      value={form.departureTime}
                      onChange={update('departureTime')}
                      className="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="post-seats" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    Seats Offered
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <select
                      id="post-seats"
                      value={form.totalSeats}
                      onChange={update('totalSeats')}
                      className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} Seat{n > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="post-cost" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    Fuel Split per Seat ({CURRENCY})
                  </label>
                  <input
                    id="post-cost"
                    type="number"
                    min="0"
                    step="10"
                    value={form.costShare}
                    onChange={update('costShare')}
                    placeholder="0 for free split"
                    className="w-full px-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
                  />
                </div>

                <div>
                  <label htmlFor="post-preference" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    Ride Preference
                  </label>
                  <select
                    id="post-preference"
                    value={form.ridePreference}
                    onChange={update('ridePreference')}
                    className="w-full px-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  >
                    <option value="any">Open to All Students</option>
                    <option value="women_only">Women Only</option>
                    <option value="men_only">Men Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="post-vehicle" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                  Vehicle Details (Model &amp; Color)
                </label>
                <div className="relative">
                  <Car className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                  <input
                    id="post-vehicle"
                    type="text"
                    maxLength={150}
                    value={form.vehicleDescription}
                    onChange={update('vehicleDescription')}
                    placeholder="e.g. White Suzuki Alto · AC on"
                    className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="post-notes" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                  Pickup Notes (optional)
                </label>
                <textarea
                  id="post-notes"
                  rows={3}
                  maxLength={500}
                  value={form.notes}
                  onChange={update('notes')}
                  placeholder="Exact pickup spot, waiting grace time (e.g. 5 mins), luggage info..."
                  className="w-full px-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none resize-none"
                />
              </div>

              <div className="bg-[#C1F11D]/35 border border-[#141413]/15 rounded-xl px-4 py-3 flex items-center gap-3 text-xs font-semibold text-[#141413]">
                <ShieldCheck className="w-4 h-4 text-[#0E7C5B] shrink-0" />
                Only students with verified university emails can view full details or request a seat.
              </div>

              {error && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              <button
                id="post-ride-submit"
                type="submit"
                disabled={loading || success}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#141413] hover:bg-[#2A2A27] text-white font-bold py-3.5 rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Publishing...' : (
                  <>
                    Publish Campus Ride
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
