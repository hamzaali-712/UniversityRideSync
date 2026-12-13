import { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../controllers/useAuth';
import { Menu, X, Plus, LogOut, ShieldCheck, User } from 'lucide-react';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const handleAnchor = (anchorId) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/' + anchorId);
      return;
    }
    const el = document.querySelector(anchorId);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const publicLinks = [
    { label: 'Services', anchor: '#services' },
    { label: 'Safety', anchor: '#safety' },
    { label: 'Campus Hubs', anchor: '#campus-hubs' },
    { label: 'How It Works', anchor: '#how-it-works' },
  ];

  const authLinks = [
    { to: '/dashboard', label: 'Find Rides' },
    { to: '/my-rides', label: 'My Rides' },
    { to: '/profile', label: 'Profile' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F6F6F1]/92 backdrop-blur-md border-b border-[#DFDFD6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          className="flex items-center gap-2.5 group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#C1F11D] border border-[#141413]/15 flex items-center justify-center overflow-hidden shadow-xs">
            <img src="/logo.png" alt="UniRideSync" className="w-6 h-6 object-contain" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-bold tracking-tight text-[#141413]">
              UniRideSync
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#141413] text-[#C1F11D]">
              <ShieldCheck className="w-3 h-3" />
              .edu Only
            </span>
          </div>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {isAuthenticated
            ? authLinks.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#141413] text-white'
                        : 'text-[#52524C] hover:text-[#141413] hover:bg-[#ECECE4]'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))
            : publicLinks.map(({ label, anchor }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleAnchor(anchor)}
                  className="px-4 py-2 rounded-full text-sm font-semibold text-[#52524C] hover:text-[#141413] hover:bg-[#ECECE4] transition-colors cursor-pointer"
                >
                  {label}
                </button>
              ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/post-ride"
                className="inline-flex items-center gap-1.5 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] text-sm font-bold px-4 py-2.5 rounded-full border border-[#141413]/15 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Offer Ride
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#DFDFD6] text-xs font-semibold text-[#141413] hover:bg-[#ECECE4] transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#0E7C5B]" />
                <span className="max-w-[120px] truncate">{user?.name || 'Student'}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#52524C] hover:text-red-600 px-3 py-2 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-semibold text-[#141413] hover:bg-[#ECECE4] rounded-full transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] text-sm font-bold px-5 py-2.5 rounded-full border border-[#141413]/15 transition-colors"
              >
                Join with .edu
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-xl border border-[#DFDFD6] bg-white text-[#141413] hover:bg-[#ECECE4] transition-colors cursor-pointer"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#DFDFD6] px-4 py-5 flex flex-col gap-2 animate-fade-in shadow-lg">
          {isAuthenticated ? (
            <>
              {authLinks.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#F6F6F1]'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <Link
                to="/post-ride"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-1.5 bg-[#C1F11D] text-[#141413] font-bold py-3 rounded-xl text-sm"
              >
                <Plus className="w-4 h-4" />
                Offer a Ride
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 w-full text-center py-2.5 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 cursor-pointer"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              {publicLinks.map(({ label, anchor }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleAnchor(anchor)}
                  className="text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#141413] hover:bg-[#F6F6F1] cursor-pointer"
                >
                  {label}
                </button>
              ))}
              <div className="h-px bg-[#DFDFD6] my-2" />
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 rounded-xl text-sm font-semibold border border-[#DFDFD6] text-[#141413]"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-3 rounded-xl text-sm font-bold bg-[#C1F11D] text-[#141413]"
              >
                Join with University Email
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
