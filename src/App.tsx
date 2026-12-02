import { useCallback, useEffect, useState } from 'react';
import { AboutView } from './components/AboutView';
import { AchievementsView } from './components/AchievementsView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CalendarNoticesView } from './components/CalendarNoticesView';
import { ClubsView } from './components/ClubsView';
import { ContactView } from './components/ContactView';
import { EventsView } from './components/EventsView';
import { FacultyView } from './components/FacultyView';
import { FeedbackView } from './components/FeedbackView';
import { GalleryView } from './components/GalleryView';
import { HomeView } from './components/HomeView';
import { ALL_MODULES, Navbar } from './components/Navbar';
import { RegisterView } from './components/RegisterView';
import { AuthProvider, useAuth } from './context/AuthContext';
import type {
  CampusEvent,
  CampusOverviewResponse,
  Club,
  FacultyCoordinator,
  ModuleKey,
} from './types/campus';

function CampusSphereShell() {
  const { authError, clearAuthError } = useAuth();
  const [activeModule, setActiveModule] = useState<ModuleKey>('about');
  const [data, setData] = useState<CampusOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [regType, setRegType] = useState<'event' | 'club'>('event');
  const [regEventId, setRegEventId] = useState<number | null>(null);
  const [regClubId, setRegClubId] = useState<number | null>(null);
  const [contactFaculty, setContactFaculty] =
    useState<FacultyCoordinator | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/campus-overview');
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(
          errBody.error || 'Unable to load CampusSphere directory.'
        );
      }
      const json: CampusOverviewResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach CampusSphere server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleRegisterEvent = (event: CampusEvent) => {
    setRegType('event');
    setRegEventId(event.id);
    setActiveModule('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegisterClub = (club: Club) => {
    setRegType('club');
    setRegClubId(club.id);
    setActiveModule('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactFaculty = (faculty: FacultyCoordinator) => {
    setContactFaculty(faculty);
    setActiveModule('contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <Navbar
        activeModule={activeModule}
        onSelectModule={(mod) => setActiveModule(mod)}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {authError && activeModule !== 'admin' && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-sm flex items-start justify-between gap-4"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="text-xs font-semibold hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        {loading ? (
          <div className="space-y-6 py-8">
            <div className="h-8 w-64 bg-[#EBE6DF] rounded-md animate-pulse" />
            <div className="h-64 w-full bg-[#EBE6DF] rounded-xl animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-48 bg-[#EBE6DF] rounded-xl animate-pulse" />
              <div className="h-48 bg-[#EBE6DF] rounded-xl animate-pulse" />
              <div className="h-48 bg-[#EBE6DF] rounded-xl animate-pulse" />
            </div>
          </div>
        ) : error || !data ? (
          <div className="p-8 bg-white border border-[#E7E2D8] rounded-xl text-center space-y-4">
            <h1 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Unable to load CampusSphere directory
            </h1>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              {error || 'Please try refreshing the campus directory.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadOverview();
              }}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {activeModule === 'home' && (
              <HomeView
                data={data}
                onNavigate={setActiveModule}
                onRegisterEvent={handleRegisterEvent}
                onRegisterClub={handleRegisterClub}
              />
            )}
            {activeModule === 'events' && (
              <EventsView
                events={data.events}
                clubs={data.clubs}
                facultyCoordinators={data.facultyCoordinators}
                galleryItems={data.galleryItems}
                onRegisterEvent={handleRegisterEvent}
                onEventsChanged={() => void loadOverview()}
              />
            )}
            {activeModule === 'clubs' && (
              <ClubsView
                clubs={data.clubs}
                facultyCoordinators={data.facultyCoordinators}
                onRegisterClub={handleRegisterClub}
              />
            )}
            {activeModule === 'register' && (
              <RegisterView
                events={data.events}
                clubs={data.clubs}
                preselectedType={regType}
                preselectedEventId={regEventId}
                preselectedClubId={regClubId}
                onRegistrationChanged={() => void loadOverview()}
              />
            )}
            {activeModule === 'calendar' && (
              <CalendarNoticesView
                events={data.events}
                notices={data.notices}
                clubs={data.clubs}
                facultyCoordinators={data.facultyCoordinators}
                galleryItems={data.galleryItems}
                onRegisterEvent={handleRegisterEvent}
                onDataChanged={() => void loadOverview()}
              />
            )}
            {activeModule === 'achievements' && (
              <AchievementsView achievements={data.achievements} />
            )}
            {activeModule === 'gallery' && (
              <GalleryView
                items={data.galleryItems}
                onGalleryChanged={() => void loadOverview()}
              />
            )}
            {activeModule === 'faculty' && (
              <FacultyView
                facultyCoordinators={data.facultyCoordinators}
                clubs={data.clubs}
                onContactFaculty={handleContactFaculty}
              />
            )}
            {activeModule === 'feedback' && (
              <FeedbackView
                feedbackEntries={data.feedbackEntries}
                onFeedbackSubmitted={() => void loadOverview()}
              />
            )}
            {activeModule === 'contact' && (
              <ContactView preselectedFaculty={contactFaculty} />
            )}
            {activeModule === 'about' && (
              <AboutView data={data} onNavigate={setActiveModule} />
            )}
            {activeModule === 'admin' && (
              <AdminDashboardView
                clubs={data.clubs}
                facultyCoordinators={data.facultyCoordinators}
                onDataChanged={() => void loadOverview()}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E7E2D8] bg-[#F2EFE9]/50 mt-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-editorial text-lg font-semibold text-[#1C1917]">
              CampusSphere
            </p>
            <p className="text-xs text-[#57534E] mt-1">
              University Student Commons · Clubs, Events &amp; Academic Notices
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {ALL_MODULES.map((mod) => (
              <button
                key={mod.key}
                type="button"
                onClick={() => {
                  setActiveModule(mod.key);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-xs text-[#57534E] hover:text-[#1E3A8A] transition-colors cursor-pointer"
              >
                {mod.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CampusSphereShell />
    </AuthProvider>
  );
}
