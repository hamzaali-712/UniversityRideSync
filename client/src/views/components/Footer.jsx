import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#ECECE4] border-t border-[#DFDFD6] mt-auto text-[#141413]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-[#D6D6CC]">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#C1F11D] border border-[#141413]/15 flex items-center justify-center">
                <img src="/logo.png" alt="UniRideSync" className="w-5 h-5 object-contain" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight">UniRideSync</span>
            </Link>
            <p className="text-sm text-[#52524C] leading-relaxed max-w-xs">
              Student-only campus ride coordination. Verified university emails, transparent fuel splits, and trusted peer commutes.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#52524C] mb-3">Platform</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/dashboard" className="hover:underline">Find a Ride</Link></li>
              <li><Link to="/post-ride" className="hover:underline">Offer Seats</Link></li>
              <li><Link to="/my-rides" className="hover:underline">My Rides</Link></li>
              <li><Link to="/profile" className="hover:underline">Student Profile</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#52524C] mb-3">Campus Safety</p>
            <ul className="space-y-2 text-sm">
              <li><a href="/#safety" className="hover:underline">.edu Email Verification</a></li>
              <li><a href="/#campus-hubs" className="hover:underline">Campus Pickup Hubs</a></li>
              <li><a href="/#how-it-works" className="hover:underline">How Coordination Works</a></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#52524C] mb-3">Account & Legal</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/signup" className="hover:underline">Create .edu Account</Link></li>
              <li><Link to="/login" className="hover:underline">Student Login</Link></li>
              <li><Link to="/terms" className="hover:underline">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:underline">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52524C]">
          <div className="inline-flex items-center gap-2 font-medium text-[#141413]">
            <ShieldCheck className="w-4 h-4 text-[#0E7C5B]" />
            <span>Exclusively for verified university communities (.edu / .edu.pk)</span>
          </div>
          <p>© {new Date().getFullYear()} UniRideSync. Built for campus commuters.</p>
        </div>
      </div>
    </footer>
  );
}
