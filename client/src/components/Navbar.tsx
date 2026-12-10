import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, Menu, Sparkles, X } from 'lucide-react';

interface NavbarProps {
  user: User | null;
  onOpenSignIn: () => void;
  onSignOut: () => void;
}

export function BrieflyLogo() {
  return (
    <a href="#home" className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7965FF] to-[#55D6E8] shadow-lg shadow-[#7965FF]/30">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 2v5h5M9 13h6M9 17h4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <Sparkles className="absolute -right-1 -top-1 h-3.5 w-3.5 text-[#55D6E8] drop-shadow" />
      </span>
      <span className="font-heading text-lg font-extrabold tracking-tight text-white">
        BRIEFLY
      </span>
    </a>
  );
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'About', href: '#about' },
];

export function Navbar({ user, onOpenSignIn, onSignOut }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/10 bg-[#0B1020]/80 backdrop-blur-xl shadow-lg shadow-black/20'
          : 'bg-[#0B1020]/60 backdrop-blur-md border-b border-transparent'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
      >
        <BrieflyLogo />

        <div className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#B6A9FF]/90 transition-colors hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User avatar'}
                    className="h-6 w-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7965FF] text-xs font-bold text-white">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <span className="max-w-[140px] truncate text-xs font-medium text-white">
                  {user.displayName || user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-[#B6A9FF] transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenSignIn}
                className="rounded-xl px-4 py-2 text-sm font-medium text-[#B6A9FF] transition-colors hover:bg-white/5 hover:text-white cursor-pointer"
              >
                Sign In
              </button>
              <a
                href="#dashboard"
                className="btn-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#7965FF]/35"
              >
                Get Started
              </a>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-white md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0B1020]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#B6A9FF] hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-3 border-t border-white/10 pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="flex-1 rounded-xl border border-white/15 py-2 text-sm font-medium text-white"
                >
                  Sign Out ({user.displayName?.split(' ')[0] || 'Account'})
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenSignIn();
                    }}
                    className="flex-1 rounded-xl border border-white/15 py-2 text-sm font-medium text-white"
                  >
                    Sign In
                  </button>
                  <a
                    href="#dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="btn-gradient flex-1 rounded-xl py-2 text-center text-sm font-semibold text-white"
                  >
                    Get Started
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
