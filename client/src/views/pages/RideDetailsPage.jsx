import { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Calendar,
  Users,
  Wallet,
  Car,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  MessageSquare,
  Send,
  Star,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ParticipantRow from '../components/ParticipantRow';
import { useRideDetail } from '../../controllers/useRides';
import { useAuth } from '../../controllers/useAuth';
import { getMessages, sendMessage } from '../../services/messageService';
import { cancelRide, completeRide, submitRating } from '../../services/rideService';

const CURRENCY = import.meta.env.VITE_CURRENCY_LABEL || 'PKR';

function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-[#DFDFD6] p-4 flex flex-col gap-1.5">
      <div className="text-[#52524C]">{icon}</div>
      <p className="text-[11px] text-[#52524C] font-bold uppercase tracking-wider">{label}</p>
      <p className="text-lg font-extrabold text-[#141413] num-tabular">{value}</p>
    </div>
  );
}

export default function RideDetailsPage() {
  const { id: rideId } = useParams();
  const { user: currentUser } = useAuth();
  const {
    ride,
    loading,
    error,
    actionLoading,
    accept,
    decline,
    requestSeat,
    withdraw,
    refresh,
  } = useRideDetail(rideId);

  const [chatMessages, setChatMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [chatLoading, setChatLoading] = useState(true);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingMsg, setRatingMsg] = useState('');
  const chatEndRef = useRef(null);
  const lastTimestampRef = useRef(null);

  const isDriver = Boolean(currentUser?.id && ride?.driver?.id === currentUser.id);
  const isAcceptedRider = Boolean(
    ride?.myRequest?.status === 'accepted' ||
      ride?.participants?.some((p) => p.user.id === currentUser?.id)
  );
  const canChat = Boolean(currentUser && (isDriver || isAcceptedRider));

  const formatMsg = (m) => ({
    id: m._id,
    senderId: typeof m.senderId === 'object' ? m.senderId._id : m.senderId,
    senderName: typeof m.senderId === 'object' ? m.senderId.name : 'Student',
    text: m.text,
    createdAt: m.createdAt,
    timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  useEffect(() => {
    if (!rideId || !canChat) return undefined;
    let active = true;
    getMessages(rideId, { limit: 100 })
      .then((data) => {
        if (!active) return;
        const msgs = (data.messages || []).map(formatMsg);
        setChatMessages(msgs);
        if (msgs.length > 0) {
          lastTimestampRef.current = msgs[msgs.length - 1].createdAt;
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChatLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rideId, canChat]);

  // Cursor-based live polling every 4s while tab is visible
  useEffect(() => {
    if (!rideId || !canChat || ride?.status === 'cancelled') return undefined;

    const timer = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const data = await getMessages(rideId, {
          after: lastTimestampRef.current || undefined,
          limit: 50,
        });
        const incoming = (data.messages || []).map(formatMsg);
        if (incoming.length > 0) {
          lastTimestampRef.current = incoming[incoming.length - 1].createdAt;
          setChatMessages((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const unique = incoming.filter((m) => !seen.has(m.id));
            return unique.length > 0 ? [...prev, ...unique] : prev;
          });
        }
      } catch {
        // silent poll retry
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [rideId, canChat, ride?.status]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = newMsg.trim();
    if (!text || chatSending) return;
    setNewMsg('');
    setChatError('');
    setChatSending(true);
    try {
      const m = await sendMessage(rideId, text);
      const formatted = formatMsg(m);
      lastTimestampRef.current = formatted.createdAt || lastTimestampRef.current;
      setChatMessages((prev) => {
        if (prev.some((p) => p.id === formatted.id)) return prev;
        return [...prev, formatted];
      });
    } catch (err) {
      setNewMsg(text);
      setChatError(err.message || 'Could not send message');
    } finally {
      setChatSending(false);
    }
  };

  const handleCancelRide = async () => {
    if (!window.confirm('Cancel this ride and notify accepted passengers?')) return;
    setStatusLoading(true);
    setStatusError('');
    try {
      await cancelRide(rideId);
      await refresh();
    } catch (err) {
      setStatusError(err.message || 'Could not cancel ride');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleCompleteRide = async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      await completeRide(rideId);
      await refresh();
    } catch (err) {
      setStatusError(err.message || 'Could not complete ride');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    if (!ratingTarget) return;
    setStatusError('');
    setRatingMsg('');
    try {
      await submitRating(rideId, ratingTarget.id, ratingScore, ratingComment);
      setRatingMsg(`Rated ${ratingTarget.name} (${ratingScore}/5).`);
      setRatingTarget(null);
      setRatingComment('');
      await refresh();
    } catch (err) {
      setStatusError(err.message || 'Could not submit rating');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#DFDFD6] border-t-[#141413] rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-center px-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#141413] mb-2">Ride unavailable</h1>
            <p className="text-sm text-[#52524C] mb-6">{error || 'This ride could not be loaded.'}</p>
            <Link to="/dashboard" className="font-bold text-sm text-[#141413] underline">
              Back to Campus Feed
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canModifyRide = isDriver && ['open', 'full', 'closed'].includes(ride.status);
  const myReqStatus = ride.myRequest?.status;
  const driverInitials =
    ride.driver?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'DR';

  const rateablePeers = isDriver
    ? (ride.participants || []).map((p) => p.user)
    : isAcceptedRider && ride.driver?.id
    ? [ride.driver]
    : [];

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#52524C] hover:text-[#141413] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Campus Feed
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#141413]">
              {ride.origin} → {ride.destination}
            </h1>
            <p className="text-xs text-[#52524C] mt-1">
              University-exclusive trip · {ride.driver?.university || 'Verified Campus'}
            </p>
          </div>
          <span className="self-start sm:self-center text-xs font-extrabold uppercase tracking-wider px-4 py-2 rounded-full bg-[#C1F11D] text-[#141413] border border-[#141413]/15">
            {ride.status}
          </span>
        </div>

        {(error || statusError) && (
          <div role="alert" className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
            {error || statusError}
          </div>
        )}

        {ratingMsg && (
          <div className="mb-6 bg-emerald-50 border border-emerald-200 text-[#0E7C5B] px-4 py-3 rounded-2xl text-sm font-semibold">
            {ratingMsg}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Balanced 4-Card Info Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <InfoCard
                icon={<Clock className="w-4 h-4" />}
                label="Departure"
                value={new Date(ride.departureTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              />
              <InfoCard
                icon={<Calendar className="w-4 h-4" />}
                label="Date"
                value={new Date(ride.departureTime).toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                })}
              />
              <InfoCard
                icon={<Users className="w-4 h-4" />}
                label="Seats Left"
                value={`${ride.seatsAvailable} / ${ride.totalSeats}`}
              />
              <InfoCard
                icon={<Wallet className="w-4 h-4" />}
                label="Fuel Split"
                value={ride.costShare > 0 ? `${CURRENCY} ${ride.costShare}` : 'Free'}
              />
            </div>

            {/* Participants & Requests */}
            <section className="bg-white rounded-3xl border border-[#DFDFD6] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-[#141413]">Confirmed Riders &amp; Requests</h2>
                {isDriver && ride.pendingRequests?.length > 0 && (
                  <span className="text-xs font-bold bg-[#C1F11D] text-[#141413] px-3 py-1 rounded-full num-tabular">
                    {ride.pendingRequests.length} Pending
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {isDriver &&
                  ride.pendingRequests?.map((p) => (
                    <ParticipantRow
                      key={p.id}
                      participant={p}
                      onAccept={accept}
                      onDecline={decline}
                      loading={actionLoading}
                    />
                  ))}
                {ride.participants?.map((p) => (
                  <ParticipantRow key={p.id} participant={p} loading={actionLoading} />
                ))}
                {(!ride.pendingRequests?.length && !ride.participants?.length) && (
                  <p className="text-sm text-[#52524C] py-3">
                    {canChat
                      ? 'No passengers confirmed yet.'
                      : 'Confirmed co-riders become visible once your seat request is accepted.'}
                  </p>
                )}
              </div>
            </section>

            {/* Live Pickup Coordination Chat */}
            {canChat && (
              <section className="bg-white rounded-3xl border border-[#DFDFD6] p-6">
                <h2 className="text-lg font-bold text-[#141413] mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#0E7C5B]" />
                  Pickup Coordination Chat
                </h2>

                <div className="border border-[#DFDFD6] rounded-2xl bg-[#F6F6F1] p-4 flex flex-col h-80">
                  <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1">
                    {chatLoading ? (
                      <p className="text-xs text-[#52524C] text-center py-8">Loading thread...</p>
                    ) : chatMessages.length === 0 ? (
                      <p className="text-xs text-[#52524C] text-center py-8">
                        Coordinate your campus gate or landmark pickup spot here.
                      </p>
                    ) : (
                      chatMessages.map((msg) => {
                        const isMe = currentUser?.id === msg.senderId;
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                          >
                            <div className="flex items-center gap-1.5 mb-0.5 text-[10px] text-[#52524C]">
                              <span className="font-bold text-[#141413]">{msg.senderName}</span>
                              <span className="num-tabular">{msg.timestamp}</span>
                            </div>
                            <div
                              className={`px-3.5 py-2 rounded-2xl text-xs max-w-xs sm:max-w-sm leading-relaxed ${
                                isMe
                                  ? 'bg-[#141413] text-white rounded-tr-none'
                                  : 'bg-white border border-[#DFDFD6] text-[#141413] rounded-tl-none'
                              }`}
                            >
                              {msg.text}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {chatError && <p className="text-xs text-red-600 mb-2">{chatError}</p>}

                  {ride.status !== 'cancelled' ? (
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                      <input
                        type="text"
                        value={newMsg}
                        onChange={(e) => setNewMsg(e.target.value)}
                        placeholder="Message pickup spot or ETA..."
                        disabled={chatSending}
                        className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-[#DFDFD6] bg-white focus:border-[#141413] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={chatSending || !newMsg.trim()}
                        className="inline-flex items-center gap-1.5 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] px-4 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-[#52524C] text-center py-2">
                      Messaging is closed because this ride was cancelled.
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* Post-Ride Mutual Rating Panel */}
            {ride.status === 'completed' && rateablePeers.length > 0 && (
              <section className="bg-white rounded-3xl border border-[#DFDFD6] p-6">
                <h2 className="text-lg font-bold text-[#141413] mb-2">Rate Your Ride Peers</h2>
                <p className="text-xs text-[#52524C] mb-4">
                  Select a participant from this completed trip to leave a verified review.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {rateablePeers.map((peer) => (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => setRatingTarget(peer)}
                      className={`text-xs font-bold px-3.5 py-2 rounded-full border cursor-pointer ${
                        ratingTarget?.id === peer.id
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-[#F6F6F1] text-[#141413] border-[#DFDFD6]'
                      }`}
                    >
                      Rate {peer.name}
                    </button>
                  ))}
                </div>

                {ratingTarget && (
                  <form onSubmit={handleRatingSubmit} className="space-y-3 bg-[#F6F6F1] p-4 rounded-2xl border border-[#DFDFD6]">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#141413]">Score for {ratingTarget.name}:</span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatingScore(star)}
                          aria-label={`Rate ${star} stars`}
                          className="cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= ratingScore ? 'fill-[#141413] text-[#141413]' : 'text-[#CFCFC5]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      placeholder="Optional feedback..."
                      maxLength={300}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#DFDFD6] bg-white focus:border-[#141413] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                    >
                      Submit Rating
                    </button>
                  </form>
                )}
              </section>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-5">
            <div className="bg-white rounded-3xl border border-[#DFDFD6] p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-[#141413] text-[#C1F11D] font-extrabold text-xl flex items-center justify-center mx-auto mb-3">
                {driverInitials}
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <h3 className="font-bold text-[#141413] text-lg">{ride.driver?.name}</h3>
                <ShieldCheck className="w-4 h-4 text-[#0E7C5B]" />
              </div>
              <p className="text-xs text-[#52524C] mt-0.5">
                {ride.driver?.university || 'Verified Student'}
                {ride.driver?.department ? ` · ${ride.driver.department}` : ''}
              </p>
              <div className="mt-4 pt-4 border-t border-[#ECECE4] flex justify-center gap-6">
                <div>
                  <p className="text-xl font-extrabold text-[#141413] num-tabular">
                    {ride.driver?.totalRatings > 0 ? ride.driver.rating.toFixed(1) : 'New'}
                  </p>
                  <p className="text-xs text-[#52524C]">
                    {ride.driver?.totalRatings > 0 ? `${ride.driver.totalRatings} reviews` : 'First trips'}
                  </p>
                </div>
              </div>
            </div>

            {ride.vehicleDescription && (
              <div className="bg-white rounded-2xl border border-[#DFDFD6] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#52524C] mb-2">Vehicle</p>
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#141413]">
                  <Car className="w-4 h-4 text-[#0E7C5B] shrink-0" />
                  <span>{ride.vehicleDescription}</span>
                </div>
              </div>
            )}

            {ride.notes && (
              <div className="bg-white rounded-2xl border border-[#DFDFD6] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#52524C] mb-2">Driver Notes</p>
                <p className="text-sm text-[#141413] leading-relaxed">{ride.notes}</p>
              </div>
            )}

            {/* Non-driver Seat Request / Withdraw Controls */}
            {!isDriver && (
              <div className="bg-white rounded-3xl border border-[#DFDFD6] p-5 space-y-3">
                <p className="font-bold text-sm text-[#141413]">Your Seat Status</p>
                {myReqStatus === 'pending' && (
                  <>
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl font-semibold">
                      Request pending driver approval
                    </p>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => withdraw(ride.myRequest._id)}
                      className="w-full py-2.5 rounded-xl border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 cursor-pointer"
                    >
                      Withdraw Request
                    </button>
                  </>
                )}
                {myReqStatus === 'accepted' && (
                  <>
                    <p className="text-xs text-[#0E7C5B] bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl font-semibold">
                      Seat confirmed! Use chat to coordinate pickup.
                    </p>
                    {['open', 'full'].includes(ride.status) && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => withdraw(ride.myRequest._id)}
                        className="w-full py-2.5 rounded-xl border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 cursor-pointer"
                      >
                        Leave Ride &amp; Free Seat
                      </button>
                    )}
                  </>
                )}
                {myReqStatus === 'rejected' && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl font-semibold">
                    Request was declined by the driver.
                  </p>
                )}
                {(!myReqStatus || myReqStatus === 'withdrawn') && ride.status === 'open' && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={requestSeat}
                    className="w-full py-3 rounded-xl bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold text-sm border border-[#141413]/15 cursor-pointer"
                  >
                    {actionLoading ? 'Sending...' : 'Request Seat'}
                  </button>
                )}
              </div>
            )}

            {/* Driver Ride Lifecycle Controls */}
            {canModifyRide && (
              <div className="bg-[#141413] text-white rounded-3xl p-5 space-y-3">
                <p className="font-bold text-sm">Manage Ride</p>
                <button
                  type="button"
                  disabled={statusLoading}
                  onClick={handleCompleteRide}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Trip Completed
                </button>
                <button
                  type="button"
                  disabled={statusLoading}
                  onClick={handleCancelRide}
                  className="w-full inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel Ride
                </button>
              </div>
            )}
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
