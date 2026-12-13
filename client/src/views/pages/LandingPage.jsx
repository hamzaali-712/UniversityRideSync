import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Car,
  Users,
  Wallet,
  MessageSquare,
  Star,
  MapPin,
  ArrowRight,
  Search,
  Lock,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../../controllers/useAuth';

const SERVICES = [
  {
    icon: Car,
    title: 'Daily Campus Commutes',
    desc: 'Catch morning lectures or return after late labs with classmates driving your exact corridor.',
    tag: 'Morning & Evening',
  },
  {
    icon: Wallet,
    title: 'Fair Fuel Splits',
    desc: 'Agree on transparent per-seat fuel shares upfront. Zero surge pricing, zero hidden commissions.',
    tag: 'Student Budget',
  },
  {
    icon: Users,
    title: 'Gender & Comfort Filters',
    desc: 'Filter for Women-Only, Men-Only, or open student carpools so every rider commutes comfortably.',
    tag: 'Student Choice',
  },
  {
    icon: MessageSquare,
    title: 'Gate-to-Gate Chat',
    desc: 'Coordinate exact campus gates, hostel blocks, or landmarks in participant-only ride threads.',
    tag: 'Live Coordination',
  },
];

const CAMPUS_HUBS = [
  'Main Campus Gate',
  'Johar Town',
  'Model Town',
  'DHA Phase 5',
  'Gulberg III',
  'Bahria Town',
  'Iqbal Town',
  'Canal Road',
  'Wapda Town',
  'Township',
  'Saddar',
  'Hostel Complex',
];

const STEPS = [
  {
    step: '1',
    title: 'Verify .edu Email',
    desc: 'Sign up with your university email and verify via 6-digit OTP. Random public accounts are blocked.',
  },
  {
    step: '2',
    title: 'Search or Offer Seats',
    desc: 'Browse upcoming rides by area, time window, and fuel split — or list empty seats in 30 seconds.',
  },
  {
    step: '3',
    title: 'Confirm & Coordinate',
    desc: 'Drivers accept requests atomically; accepted riders unlock the private pickup coordination chat.',
  },
  {
    step: '4',
    title: 'Ride & Rate Peers',
    desc: 'Complete the campus trip and leave honest mutual ratings that strengthen campus trust.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (origin.trim()) params.set('origin', origin.trim());
    if (destination.trim()) params.set('destination', destination.trim());
    const target = `/dashboard${params.toString() ? `?${params.toString()}` : ''}`;
    navigate(isAuthenticated ? target : '/login', { state: { from: target } });
  };

  const handleHubClick = (hub) => {
    const target = `/dashboard?destination=${encodeURIComponent(hub)}`;
    navigate(isAuthenticated ? target : '/signup');
  };

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      {/* Full-Bleed Campus Hero (inDrive Persuade Rhythm) */}
      <section className="px-4 sm:px-6 pt-6 pb-14">
        <div className="max-w-7xl mx-auto relative rounded-3xl overflow-hidden bg-[#141413] min-h-[540px] flex flex-col justify-between p-6 sm:p-10 lg:p-14 border border-[#141413]">
          <img
            src="/uni-1.jpg"
            alt="Verified university students carpooling to campus"
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141413] via-[#141413]/75 to-[#141413]/45" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 bg-white/12 backdrop-blur-sm text-white text-xs font-semibold px-3.5 py-1.5 rounded-full border border-white/15">
              <ShieldCheck className="w-4 h-4 text-[#C1F11D]" />
              Verified University Student Network
            </span>
            <span className="text-xs font-semibold text-white/75">
              .edu &amp; .edu.pk exclusive
            </span>
          </div>

          <div className="relative z-10 max-w-3xl mt-10 mb-8">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.06] mb-5">
              <span className="inline-block bg-[#C1F11D] text-[#141413] px-3 py-1 rounded-xl mr-2 mb-1">
                Campus rides
              </span>
              for the fuel split you both agree on
            </h1>
            <p className="text-base sm:text-lg text-white/80 max-w-xl leading-relaxed">
              Skip crowded shuttle queues and expensive solo cabs. Coordinate daily commutes exclusively with verified students heading to your university.
            </p>
          </div>

          {/* Working Hero Quick Search */}
          <div className="relative z-10 bg-white rounded-2xl p-3 sm:p-4 shadow-xl border border-white/20">
            <form
              onSubmit={handleQuickSearch}
              className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
            >
              <div className="md:col-span-4 relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Pickup area (e.g. Johar Town)"
                  aria-label="Pickup area"
                  className="w-full pl-10 pr-3 py-3 rounded-xl bg-[#F6F6F1] text-sm font-medium text-[#141413] placeholder-[#73736B] focus:outline-none focus:ring-2 focus:ring-[#141413]"
                />
              </div>
              <div className="md:col-span-4 relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0E7C5B]" />
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Campus / Gate (e.g. Main Campus)"
                  aria-label="Campus or destination"
                  className="w-full pl-10 pr-3 py-3 rounded-xl bg-[#F6F6F1] text-sm font-medium text-[#141413] placeholder-[#73736B] focus:outline-none focus:ring-2 focus:ring-[#141413]"
                />
              </div>
              <div className="md:col-span-4 flex flex-col sm:flex-row gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold text-sm px-5 py-3 rounded-xl transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  Find Rides
                </button>
                <Link
                  to={isAuthenticated ? '/post-ride' : '/signup'}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#141413] hover:bg-[#2A2A27] text-white font-bold text-sm px-4 py-3 rounded-xl transition-colors whitespace-nowrap"
                >
                  Offer Seats
                </Link>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Services Section (Clean 2x2 Editorial Grid) */}
      <section id="services" className="py-14 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#141413]">
                One campus network, every commute
              </h2>
              <p className="text-[#52524C] mt-2 max-w-xl">
                Built around university timetables, semester budgets, and real student safety standards.
              </p>
            </div>
            <Link
              to={isAuthenticated ? '/dashboard' : '/signup'}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#141413] hover:underline self-start"
            >
              Explore open student rides
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {SERVICES.map(({ icon: Icon, title, desc, tag }) => (
              <div
                key={title}
                className="bg-white rounded-2xl border border-[#DFDFD6] p-7 flex flex-col justify-between gap-6 hover:border-[#141413]/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#C1F11D] text-[#141413] flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F6F6F1] text-[#52524C] border border-[#DFDFD6]">
                    {tag}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#141413] mb-2">{title}</h3>
                  <p className="text-sm text-[#52524C] leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Signature Electric Lime Safety Block */}
      <section id="safety" className="py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto bg-[#C1F11D] rounded-3xl p-8 sm:p-12 lg:p-14 border border-[#141413]/15 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#141413] leading-tight mb-4">
              Your campus safety is non-negotiable
            </h2>
            <p className="text-[#141413]/85 text-base sm:text-lg leading-relaxed max-w-2xl mb-8">
              Every driver and passenger must verify an active university email before seeing ride details or opening pickup chat. No anonymous public accounts, ever.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 bg-[#141413] hover:bg-[#2A2A27] text-white font-bold text-sm px-6 py-3.5 rounded-full transition-colors"
              >
                Verify Your .edu Email
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/terms"
                className="inline-flex items-center gap-2 bg-white/70 hover:bg-white text-[#141413] font-bold text-sm px-6 py-3.5 rounded-full transition-colors"
              >
                Safety Standards
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {[
              { icon: Lock, title: 'Strict .edu / .edu.pk Gate', text: '6-digit OTP verification required for every student.' },
              { icon: Star, title: 'Mutual Post-Ride Ratings', text: 'Transparent peer feedback updated on every completed trip.' },
              { icon: ShieldCheck, title: 'Participant-Only Threads', text: 'Only confirmed riders & the driver can access pickup chat.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white/85 rounded-2xl p-4 flex items-start gap-3.5 border border-[#141413]/10">
                <div className="w-9 h-9 rounded-xl bg-[#141413] text-[#C1F11D] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[#141413]">{title}</p>
                  <p className="text-xs text-[#52524C] mt-0.5 leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Campus Hubs Pill Cloud (inDrive City Cloud Pattern) */}
      <section id="campus-hubs" className="py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mb-3">
            Popular campus corridors &amp; hubs
          </h2>
          <p className="text-[#52524C] mb-8">
            Click any pickup zone or campus gate to jump straight into matching student rides.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {CAMPUS_HUBS.map((hub) => (
              <button
                key={hub}
                type="button"
                onClick={() => handleHubClick(hub)}
                className="px-4 py-2 rounded-full bg-[#C1F11D] hover:bg-[#141413] text-[#141413] hover:text-[#C1F11D] font-bold text-sm border border-[#141413]/15 transition-colors cursor-pointer"
              >
                {hub}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works + Campus Visual */}
      <section id="how-it-works" className="py-14 px-4 sm:px-6 bg-white border-t border-[#DFDFD6]">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] leading-tight mb-4">
              From hostel gate to lecture hall in four steps
            </h2>
            <p className="text-[#52524C] leading-relaxed mb-6">
              Built to remove guesswork from campus carpooling — atomic seat booking ensures nobody gets double-booked on the last seat.
            </p>
            <div className="rounded-2xl overflow-hidden border border-[#DFDFD6] relative h-56 bg-[#141413]">
              <img
                src="/uni-0.jpg"
                alt="University campus road"
                className="w-full h-full object-cover opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141413]/90 via-transparent to-transparent flex items-end p-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#C1F11D]">
                    Student Transit Community
                  </p>
                  <p className="text-sm font-bold text-white mt-0.5">
                    Fewer solo cars at campus gates. Lower monthly fuel bills.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {STEPS.map(({ step, title, desc }) => (
              <div
                key={step}
                className="bg-[#F6F6F1] rounded-2xl border border-[#DFDFD6] p-6"
              >
                <span className="inline-flex w-8 h-8 rounded-full bg-[#141413] text-[#C1F11D] text-sm font-extrabold items-center justify-center mb-4 num-tabular">
                  {step}
                </span>
                <h3 className="font-bold text-lg text-[#141413] mb-1.5">{title}</h3>
                <p className="text-sm text-[#52524C] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
