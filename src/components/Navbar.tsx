import { LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { ModuleKey } from '../types/campus';

export const ALL_MODULES: { key: ModuleKey; label: string }[] = [
  { key: 'about', label: 'About' },
  { key: 'home', label: 'Home' },
  { key: 'admin', label: 'Admin' },
  { key: 'events', label: 'Events' },
  { key: 'clubs', label: 'Clubs' },
  { key: 'register', label: 'Register' },
  { key: 'calendar', label: 'Calendar & Notices' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'faculty', label: 'Faculty Coordinator' },
  { key: 'feedback', label: 'Feedback' },
  { key: 'contact', label: 'Contact' },
];

const PRIMARY_TOP_LINKS: { key: ModuleKey; label: string }[] = [
  { key: 'about', label: 'About' },
  { key: 'home', label: 'Home' },
  { key: 'admin', label: 'Admin' },
  { key: 'events', label: 'Events' },
  { key: 'clubs', label: 'Clubs' },
];

interface NavbarProps {
  activeModule: ModuleKey;
  onSelectModule: (mod: ModuleKey) => void;
}

export function Navbar({ activeModule, onSelectModule }: NavbarProps) {
  const { user, signInWithGoogle, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (mod: ModuleKey) => {
    onSelectModule(mod);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E7E2D8]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('about')}
            className="font-editorial text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded-sm"
          >
            CampusSphere
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {PRIMARY_TOP_LINKS.map((item) => {
              const isActive = activeModule === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavigate(item.key)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors duration-150 cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                    isActive
                      ? 'text-[#1E3A8A] border-[#1E3A8A]'
                      : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-[#D6CEBE]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={logout}
                  title={`Signed in as ${user.email || 'Student'} — Click to sign out`}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] border border-[#D6CEBE] rounded-lg hover:bg-[#EBE6DF] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
                >
                  <span className="max-w-[110px] truncate">{displayName}</span>
                  <LogOut className="w-3.5 h-3.5 text-[#57534E]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F2EFE9] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E7E2D8] bg-[#FBF9F5] px-4 py-4 max-h-[80vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2 mb-4">
              {ALL_MODULES.map((mod) => {
                const isActive = activeModule === mod.key;
                return (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() => handleNavigate(mod.key)}
                    className={`min-h-[44px] px-3 py-2 text-left text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-white text-[#1C1917] border-[#E7E2D8] hover:bg-[#F2EFE9]'
                    }`}
                  >
                    {mod.label}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-[#E7E2D8]">
              {user ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1C1917] truncate">
                      {user.displayName || 'Student Account'}
                    </p>
                    <p className="text-xs text-[#57534E] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void logout();
                      setMobileMenuOpen(false);
                    }}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#D6CEBE] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void signInWithGoogle();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <div className="border-b border-[#E7E2D8] bg-[#F2EFE9]/70">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="CampusSphere module directory"
            className="flex items-center gap-1.5 py-2.5 overflow-x-auto no-scrollbar"
          >
            {ALL_MODULES.map((mod) => {
              const isActive = activeModule === mod.key;
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => handleNavigate(mod.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                    isActive
                      ? 'bg-[#1C1917] text-white'
                      : 'text-[#57534E] hover:text-[#1C1917] hover:bg-white/80'
                  }`}
                >
                  {mod.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
}
