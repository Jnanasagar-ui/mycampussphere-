import { CheckCircle2, Download, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type {
  AchievementItem,
  AdminDashboardData,
  CampusEvent,
  Club,
  FacultyCoordinator,
  GalleryItem,
  NoticeItem,
  UserRole,
} from '../types/campus';
import {
  AchievementEditorModal,
  ClubEditorModal,
  EventEditorModal,
  FacultyEditorModal,
  NoticeEditorModal,
} from './AdminEntityModals';
import { GalleryPhotoModal } from './GalleryPhotoModal';
import { ResilientImage } from './ResilientImage';

interface AdminDashboardViewProps {
  clubs: Club[];
  facultyCoordinators: FacultyCoordinator[];
  onDataChanged: () => void;
}

type AdminTab =
  | 'events'
  | 'notices'
  | 'gallery'
  | 'clubs'
  | 'achievements'
  | 'attendees'
  | 'faculty'
  | 'inquiries'
  | 'users';

const EVENT_CATEGORIES = [
  'Symposium',
  'Cultural',
  'Hackathon',
  'Workshop',
  'Seminar',
];

export function AdminDashboardView({
  clubs,
  facultyCoordinators,
  onDataChanged,
}: AdminDashboardViewProps) {
  const {
    user,
    userRole,
    loading: authLoading,
    authError,
    signInWithGoogle,
    logout,
    refreshSession,
    getToken,
  } = useAuth();
  const isFacultyOnly = userRole === 'faculty';
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [attendeeEventFilter, setAttendeeEventFilter] = useState('All');

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [confirmResetMode, setConfirmResetMode] = useState<'photos' | 'all' | null>(null);
  const [resetting, setResetting] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [editingGalleryItem, setEditingGalleryItem] =
    useState<GalleryItem | null>(null);

  const [clubModalOpen, setClubModalOpen] = useState(false);
  const [editingClub, setEditingClub] = useState<Club | null>(null);

  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<NoticeItem | null>(null);

  const [achievementModalOpen, setAchievementModalOpen] = useState(false);
  const [editingAchievement, setEditingAchievement] =
    useState<AchievementItem | null>(null);

  const [facultyModalOpen, setFacultyModalOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] =
    useState<FacultyCoordinator | null>(null);

  useEffect(() => {
    if (
      isFacultyOnly &&
      (activeTab === 'faculty' ||
        activeTab === 'inquiries' ||
        activeTab === 'users')
    ) {
      setActiveTab('events');
    }
  }, [isFacultyOnly, activeTab]);

  const fetchDashboard = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      setDashboard(null);
      setAccessDenied(false);
      setErrorMsg(null);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setAccessDenied(false);
    try {
      let token = await getToken(false);
      if (!token) {
        setErrorMsg('Session token unavailable. Please sign in with Google again.');
        setDashboard(null);
        return;
      }
      let res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        token = await getToken(true);
        if (token) {
          res = await fetch('/api/admin/dashboard', {
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
      if (res.status === 403) {
        setAccessDenied(true);
        setDashboard(null);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load admin workspace');
      }
      setDashboard(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load admin workspace'
      );
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, [authLoading, user, userRole, getToken]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const metrics = useMemo(() => {
    const evs = dashboard?.events || [];
    const totalEvents = evs.length;
    const totalRegistered = evs.reduce((sum, e) => sum + e.registeredCount, 0);
    const totalCapacity = evs.reduce((sum, e) => sum + e.capacity, 0);
    const utilization =
      totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;
    const galleryCount = dashboard?.galleryItems?.length || 0;
    return { totalEvents, totalRegistered, utilization, galleryCount };
  }, [dashboard]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (dashboard?.events || []).filter((ev) => {
      const matchesCat =
        filterCategory === 'All' || ev.category === filterCategory;
      const matchesQuery =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [dashboard, searchQuery, filterCategory]);

  const filteredRegistrations = useMemo(() => {
    const regs = dashboard?.registrations || [];
    if (attendeeEventFilter === 'All') return regs;
    if (attendeeEventFilter === 'Clubs') {
      return regs.filter((r) => r.registrationType === 'club');
    }
    const targetId = Number(attendeeEventFilter);
    return regs.filter((r) => r.eventId === targetId);
  }, [dashboard, attendeeEventFilter]);

  const refreshAll = async (msg?: string) => {
    if (msg) setBannerMsg(msg);
    setConfirmDeleteKey(null);
    await fetchDashboard();
    onDataChanged();
  };

  const openCreateEventModal = () => {
    setEditingEvent(null);
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: CampusEvent) => {
    setEditingEvent(ev);
    setEventModalOpen(true);
  };

  const handleUpdateUserRole = async (userId: number, role: UserRole) => {
    const token = await getToken();
    if (!token) return;
    setUpdatingUserId(userId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update user role.');
      }
      await refreshAll(`Updated account role to ${role}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update user role.'
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleToggleFeatured = async (ev: CampusEvent) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(`/api/admin/events/${ev.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isFeatured: !ev.isFeatured }),
    });
    if (res.ok) await refreshAll();
  };

  const handleDeleteEntity = async (endpoint: string, successLabel: string) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(endpoint, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshAll(successLabel);
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Delete action failed.');
    }
  };

  const handleUpdateRegStatus = async (regId: number, status: string) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(`/api/admin/registrations/${regId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await fetchDashboard();
  };

  const handleUpdateInquiryStatus = async (inqId: number, status: string) => {
    const token = await getToken();
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${inqId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await fetchDashboard();
  };

  const handleResetCampusData = async (mode: 'photos' | 'all') => {
    const token = await getToken();
    if (!token) return;
    setResetting(true);
    setErrorMsg(null);
    try {
      const endpoint =
        mode === 'photos'
          ? '/api/admin/clear-stock-photos'
          : '/api/admin/clear-demo-data';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Reset failed.');
      }
      setConfirmResetMode(null);
      await refreshAll(
        mode === 'photos'
          ? 'Removed sample stock photos. Upload your own college photos from your device.'
          : 'Cleared all sample data. You can now add your own college photos, events, notices, clubs, achievements, and faculty.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setResetting(false);
    }
  };

  const handleDownloadProjectZip = async () => {
    const token = await getToken();
    if (!token) return;
    setDownloadingZip(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/export-zip', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not export project zip.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'campussphere-vscode.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBannerMsg('Downloaded campussphere-vscode.zip for VS Code.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to download zip.'
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  if (authLoading || (user && loading && !dashboard)) {
    return (
      <div className="max-w-xl mx-auto my-8 bg-white border border-[#E7E2D8] rounded-xl p-8 text-center space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E]">
          Verifying Session
        </p>
        <h1 className="font-editorial text-2xl font-semibold text-[#1C1917]">
          Loading Management Console...
        </h1>
        <p className="text-sm text-[#57534E]">
          Checking your administrator and coordinator permissions.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-8 bg-white border border-[#E7E2D8] rounded-xl p-8 text-center space-y-4">
        <p className="text-xs font-medium uppercase tracking-widest text-[#57534E]">
          Coordinator &amp; Admin Portal
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#1C1917]">
          CampusSphere Management Console
        </h1>
        <p className="text-sm text-[#57534E] leading-relaxed">
          Sign in with an authorized Admin or Faculty Coordinator Google account
          to publish events, upload gallery photography, update clubs and
          notices, and manage campus records.
        </p>
        {authError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-xs text-left leading-relaxed"
          >
            {authError}
          </div>
        )}
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="px-6 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="max-w-xl mx-auto my-8 bg-white border border-[#E7E2D8] rounded-xl p-8 text-center space-y-5">
        <div className="space-y-2">
          <h1 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            Admin or Faculty Coordinator Access Required
          </h1>
          <p className="text-sm text-[#57534E]">
            Signed in as <span className="font-medium text-[#1C1917]">{user.email}</span>. This
            account currently holds student permissions.
          </p>
          <p className="text-xs text-[#78716C] leading-relaxed max-w-md mx-auto">
            Switch to an authorized Admin or Faculty Coordinator Google account, or ask an
            existing Administrator to grant your account access under Users &amp; Roles.
          </p>
        </div>
        {authError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-xs text-left leading-relaxed"
          >
            {authError}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
          >
            Switch Google Account
          </button>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                await refreshSession();
                await fetchDashboard();
              })();
            }}
            className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
          >
            Refresh Access
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F5F2EB] border border-[#E7E2D8] rounded-lg hover:bg-[#EAE5DA] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard && (errorMsg || authError)) {
    return (
      <div className="max-w-xl mx-auto my-8 bg-white border border-[#E7E2D8] rounded-xl p-8 text-center space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-widest text-[#991B1B]">
            Session Verification Needed
          </p>
          <h1 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            Could Not Open Admin Workspace
          </h1>
          <p className="text-sm text-[#57534E]">
            Signed in as <span className="font-medium text-[#1C1917]">{user.email}</span>.
          </p>
        </div>
        <div
          role="alert"
          className="p-3.5 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-xs text-left leading-relaxed"
        >
          {authError || errorMsg}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              void (async () => {
                await refreshSession();
                await fetchDashboard();
              })();
            }}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
          >
            Retry Connection
          </button>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
          >
            Sign In Again
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F5F2EB] border border-[#E7E2D8] rounded-lg hover:bg-[#EAE5DA] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const tabs: { key: AdminTab; label: string; count?: number; facultyAllowed?: boolean }[] = [
    { key: 'events', label: 'Events', count: dashboard?.events.length, facultyAllowed: true },
    { key: 'notices', label: 'Notices & Calendar', count: dashboard?.notices?.length, facultyAllowed: true },
    { key: 'gallery', label: 'Gallery', count: dashboard?.galleryItems?.length, facultyAllowed: true },
    { key: 'clubs', label: 'Clubs', count: dashboard?.clubs?.length, facultyAllowed: true },
    { key: 'achievements', label: 'Achievements', count: dashboard?.achievements?.length, facultyAllowed: true },
    { key: 'attendees', label: 'Roster', count: dashboard?.registrations.length, facultyAllowed: true },
    { key: 'faculty', label: 'Faculty', count: dashboard?.facultyCoordinators?.length },
    { key: 'inquiries', label: 'Inquiries & Feedback', count: (dashboard?.inquiries.length || 0) + (dashboard?.feedbackEntries?.length || 0) },
    { key: 'users', label: 'Users & Roles', count: dashboard?.users?.length },
  ];

  const visibleTabs = isFacultyOnly
    ? tabs.filter((t) => t.facultyAllowed)
    : tabs;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E7E2D8] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#57534E] mb-1">
            {isFacultyOnly
              ? 'Faculty Coordinator Workspace'
              : 'Full Administrator Access'}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            {isFacultyOnly
              ? 'Events, Notices & Coordinator Console'
              : 'Admin Management Dashboard'}
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-[66ch]">
            {isFacultyOnly
              ? 'Publish and update campus events, official calendar notices, gallery photos, student clubs, achievements, and attendee registration statuses.'
              : 'Complete control over every module in CampusSphere: events, notices, gallery photography, clubs, achievements, faculty coordinators, student rosters, inquiries, feedback, and user role access.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isFacultyOnly && (
            <button
              type="button"
              disabled={downloadingZip}
              onClick={() => void handleDownloadProjectZip()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#1C1917] bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F2EFE9] disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#1E3A8A]" />
              <span>
                {downloadingZip ? 'Preparing .zip...' : 'Download VS Code (.zip)'}
              </span>
            </button>
          )}
          {activeTab === 'events' && (
            <button
              type="button"
              onClick={openCreateEventModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Event</span>
            </button>
          )}
          {activeTab === 'gallery' && (
            <button
              type="button"
              onClick={() => {
                setEditingGalleryItem(null);
                setGalleryModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Photo</span>
            </button>
          )}
          {activeTab === 'clubs' && (
            <button
              type="button"
              onClick={() => {
                setEditingClub(null);
                setClubModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Club</span>
            </button>
          )}
          {activeTab === 'notices' && (
            <button
              type="button"
              onClick={() => {
                setEditingNotice(null);
                setNoticeModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Notice</span>
            </button>
          )}
          {activeTab === 'achievements' && (
            <button
              type="button"
              onClick={() => {
                setEditingAchievement(null);
                setAchievementModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Achievement</span>
            </button>
          )}
          {!isFacultyOnly && activeTab === 'faculty' && (
            <button
              type="button"
              onClick={() => {
                setEditingFaculty(null);
                setFacultyModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Coordinator</span>
            </button>
          )}
        </div>
      </div>

      {bannerMsg && (
        <div
          role="status"
          className="p-4 rounded-lg border bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D] text-sm flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {bannerMsg}
          </span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-lg border bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] text-sm"
        >
          {errorMsg}
        </div>
      )}

      <section
        aria-label="Management metrics"
        className="grid grid-cols-2 lg:grid-cols-4 border border-[#E7E2D8] rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E7E2D8]"
      >
        <div className="p-5">
          <p className="text-xs text-[#57534E] mb-1">Published Events</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {metrics.totalEvents}
          </p>
        </div>
        <div className="p-5 border-l border-[#E7E2D8] lg:border-l-0">
          <p className="text-xs text-[#57534E] mb-1">Total Seats Booked</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {metrics.totalRegistered}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#57534E] mb-1">Seat Utilization</p>
          <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums">
            {metrics.utilization}%
          </p>
        </div>
        <div className="p-5 border-l border-[#E7E2D8] lg:border-l-0">
          <p className="text-xs text-[#57534E] mb-1">Gallery Photos</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {metrics.galleryCount}
          </p>
        </div>
      </section>

      {isFacultyOnly ? (
        <section className="p-4 sm:p-5 bg-white border border-[#E7E2D8] rounded-xl flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#1C1917]">
              Faculty Coordinator Scope
            </p>
            <p className="text-xs text-[#57534E]">
              You have coordinator permissions for Events, Notices &amp; Calendar,
              College Gallery, Clubs, Achievements, and Student Registration
              statuses. Faculty Directory, User Roles, Inquiries &amp; Feedback,
              and System Settings are restricted to Admins.
            </p>
          </div>
        </section>
      ) : (
        <section className="p-4 sm:p-5 bg-white border border-[#E7E2D8] rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#1C1917]">
              Customize for Your College (Device Photos Only)
            </p>
            <p className="text-xs text-[#57534E]">
              Outside photo links are disabled. Strip sample stock photos or
              clear all sample records to enter 100% your own college content.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {confirmResetMode ? (
              <>
                <span className="text-xs font-medium text-[#991B1B] mr-1">
                  {confirmResetMode === 'photos'
                    ? 'Remove all sample stock photos?'
                    : 'Clear all sample events, clubs, notices, gallery & achievements?'}
                </span>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => void handleResetCampusData(confirmResetMode)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#991B1B] rounded-lg hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
                >
                  {resetting ? 'Clearing...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setConfirmResetMode(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmResetMode('photos')}
                  className="px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] border border-[#D6CEBE] rounded-lg hover:bg-[#EBE6DF] cursor-pointer"
                >
                  Remove Sample Stock Photos
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetMode('all')}
                  className="px-3.5 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg hover:bg-[#FEE2E2] cursor-pointer"
                >
                  Clear All Sample Data
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg overflow-x-auto max-w-full">
        {visibleTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setActiveTab(t.key);
              setConfirmDeleteKey(null);
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === t.key
                ? 'bg-white text-[#1C1917] shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {t.label}
            {t.count !== undefined ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {loading && !dashboard ? (
        <div className="p-10 bg-white border border-[#E7E2D8] rounded-xl text-center text-sm text-[#57534E]">
          Loading management workspace...
        </div>
      ) : activeTab === 'events' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg overflow-x-auto">
              {['All', ...EVENT_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    filterCategory === cat
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter events..."
                aria-label="Filter managed events"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E7E2D8] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#E7E2D8] bg-[#FBF9F5] text-xs font-semibold text-[#57534E]">
                  <th className="py-3.5 px-5">Event Title &amp; Venue</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4">Capacity</th>
                  <th className="py-3.5 px-4">Featured</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8] text-sm">
                {filteredEvents.map((ev) => {
                  const delKey = `event-${ev.id}`;
                  return (
                    <tr key={ev.id} className="hover:bg-[#FBF9F5]/70">
                      <td className="py-4 px-5">
                        <p className="font-semibold text-[#1C1917]">{ev.title}</p>
                        <p className="text-xs text-[#57534E] mt-0.5">{ev.venue}</p>
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-[#9A3412]">
                        {ev.category}
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                        {ev.eventDate} · {ev.startTime}–{ev.endTime}
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                        {ev.registeredCount} / {ev.capacity}
                      </td>
                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleFeatured(ev)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                            ev.isFeatured
                              ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                              : 'bg-[#FBF9F5] text-[#57534E] border-[#D6CEBE]'
                          }`}
                        >
                          {ev.isFeatured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="py-4 px-5 text-right">
                        {confirmDeleteKey === delKey ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteEntity(
                                  `/api/admin/events/${ev.id}`,
                                  'Event deleted.'
                                )
                              }
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditEventModal(ev)}
                              aria-label={`Edit ${ev.title}`}
                              className="p-2 text-[#57534E] hover:text-[#1E3A8A] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              aria-label={`Delete ${ev.title}`}
                              className="p-2 text-[#57534E] hover:text-[#991B1B] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'gallery' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(dashboard?.galleryItems || []).map((item) => {
            const delKey = `gal-${item.id}`;
            return (
              <div
                key={item.id}
                className="bg-white border border-[#E7E2D8] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#EBE6DF]">
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.title}
                      title={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="text-xs text-[#1E3A8A] font-medium">
                      {item.category} ·{' '}
                      <span className="font-mono tabular-nums">
                        {item.capturedDate}
                      </span>
                    </p>
                    <h3 className="font-editorial text-base font-semibold text-[#1C1917]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#57534E]">{item.location}</p>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-[#E7E2D8] flex justify-end gap-2">
                  {confirmDeleteKey === delKey ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteEntity(
                            `/api/gallery/${item.id}`,
                            'Gallery photo removed.'
                          )
                        }
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGalleryItem(item);
                          setGalleryModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'clubs' ? (
        <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
          {(dashboard?.clubs || []).map((club) => {
            const delKey = `club-${club.id}`;
            return (
              <div
                key={club.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#1E3A8A] font-medium">
                    {club.category} ·{' '}
                    <span className="font-mono tabular-nums">
                      {club.memberCount} members
                    </span>
                  </p>
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                    {club.name}
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    {club.meetingSchedule} · {club.location} · President:{' '}
                    {club.presidentName}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteKey === delKey ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteEntity(
                            `/api/admin/clubs/${club.id}`,
                            'Club deleted.'
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingClub(club);
                          setClubModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'notices' ? (
        <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
          {(dashboard?.notices || []).map((notice) => {
            const delKey = `notice-${notice.id}`;
            return (
              <div
                key={notice.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="max-w-[65ch]">
                  <p className="text-xs text-[#9A3412] font-semibold">
                    {notice.priority} · {notice.category} ·{' '}
                    <span className="font-mono text-[#57534E]">
                      {notice.referenceCode} ({notice.publishedDate})
                    </span>
                  </p>
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917] mt-0.5">
                    {notice.title}
                  </h3>
                  <p className="text-xs text-[#57534E] mt-1">{notice.issuedBy}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteKey === delKey ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteEntity(
                            `/api/admin/notices/${notice.id}`,
                            'Notice removed.'
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNotice(notice);
                          setNoticeModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'achievements' ? (
        <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
          {(dashboard?.achievements || []).map((ach) => {
            const delKey = `ach-${ach.id}`;
            return (
              <div
                key={ach.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="max-w-[65ch]">
                  <p className="text-xs text-[#9A3412] font-semibold">
                    {ach.awardLevel} · {ach.category} ·{' '}
                    <span className="font-mono text-[#57534E]">
                      {ach.achievedDate}
                    </span>
                  </p>
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917] mt-0.5">
                    {ach.title}
                  </h3>
                  <p className="text-xs text-[#57534E] mt-1">
                    {ach.recipientName} — {ach.department}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteKey === delKey ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteEntity(
                            `/api/admin/achievements/${ach.id}`,
                            'Achievement deleted.'
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAchievement(ach);
                          setAchievementModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'faculty' ? (
        <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
          {(dashboard?.facultyCoordinators || []).map((fac) => {
            const delKey = `fac-${fac.id}`;
            return (
              <div
                key={fac.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#9A3412] font-medium">
                    {fac.department} · {fac.email}
                  </p>
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                    {fac.name}
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    {fac.title} · {fac.officeLocation} ({fac.officeHours})
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteKey === delKey ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteEntity(
                            `/api/admin/faculty/${fac.id}`,
                            'Faculty coordinator removed.'
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#991B1B] rounded-md cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFaculty(fac);
                          setFacultyModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#F2EFE9] rounded-md hover:bg-[#EBE6DF] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : activeTab === 'attendees' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="attendee-filter"
              className="text-xs font-semibold text-[#57534E]"
            >
              Filter Roster by Event or Club
            </label>
            <select
              id="attendee-filter"
              value={attendeeEventFilter}
              onChange={(e) => setAttendeeEventFilter(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#E7E2D8] rounded-lg text-[#1C1917]"
            >
              <option value="All">All Registrations</option>
              <option value="Clubs">Club Memberships Only</option>
              {(dashboard?.events || []).map((ev) => (
                <option key={ev.id} value={ev.id}>
                  Event: {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-[#E7E2D8] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#E7E2D8] bg-[#FBF9F5] text-xs font-semibold text-[#57534E]">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Roll ID &amp; Dept</th>
                  <th className="py-3.5 px-4">Selection</th>
                  <th className="py-3.5 px-4">Status</th>
                  {!isFacultyOnly && (
                    <th className="py-3.5 px-5 text-right">Remove</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8] text-sm">
                {filteredRegistrations.map((reg) => (
                  <tr key={reg.id}>
                    <td className="py-4 px-5">
                      <p className="font-semibold text-[#1C1917]">
                        {reg.studentName}
                      </p>
                      <p className="text-xs text-[#57534E]">
                        {reg.studentEmail}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-mono text-xs text-[#1C1917] tabular-nums">
                        {reg.rollNumber}
                      </p>
                      <p className="text-xs text-[#57534E]">
                        {reg.department} · {reg.semester}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs">
                      <span className="font-medium text-[#1E3A8A]">
                        {reg.registrationType === 'event' ? 'Event' : 'Club'}
                      </span>
                      <p className="text-[#1C1917] font-medium mt-0.5">
                        {reg.eventTitle || reg.clubName || 'Campus Selection'}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <select
                        aria-label={`Status for ${reg.studentName}`}
                        value={reg.status}
                        onChange={(e) =>
                          void handleUpdateRegStatus(reg.id, e.target.value)
                        }
                        className="px-2.5 py-1.5 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-md text-[#1C1917]"
                      >
                        <option value="confirmed">confirmed</option>
                        <option value="waitlisted">waitlisted</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                    {!isFacultyOnly && (
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteEntity(
                              `/api/admin/registrations/${reg.id}`,
                              'Registration removed.'
                            )
                          }
                          aria-label={`Remove registration for ${reg.studentName}`}
                          className="p-2 text-[#57534E] hover:text-[#991B1B] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {filteredRegistrations.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-sm text-[#57534E]"
                    >
                      No student registrations recorded for this selection yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'inquiries' ? (
        <div className="space-y-8">
          <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
            <div className="px-5 py-3.5 bg-[#FBF9F5] border-b border-[#E7E2D8]">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                Contact Inquiries
              </h2>
            </div>
            {(dashboard?.inquiries || []).length === 0 ? (
              <p className="p-6 text-sm text-[#57534E]">
                No contact inquiries submitted yet.
              </p>
            ) : (
              (dashboard?.inquiries || []).map((inq) => (
                <div
                  key={inq.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1 max-w-[65ch]">
                    <p className="text-xs text-[#57534E]">
                      <span className="font-semibold text-[#1E3A8A]">
                        {inq.category}
                      </span>{' '}
                      · {inq.fullName} ({inq.email})
                    </p>
                    <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                      {inq.subject}
                    </h3>
                    <p className="text-sm text-[#44403C] leading-relaxed">
                      {inq.message}
                    </p>
                  </div>
                  <select
                    aria-label={`Inquiry status for ${inq.subject}`}
                    value={inq.status}
                    onChange={(e) =>
                      void handleUpdateInquiryStatus(inq.id, e.target.value)
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] shrink-0"
                  >
                    <option value="received">received</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                  </select>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-[#E7E2D8] rounded-xl divide-y divide-[#E7E2D8]">
            <div className="px-5 py-3.5 bg-[#FBF9F5] border-b border-[#E7E2D8]">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                Student Feedback Entries
              </h2>
            </div>
            {(dashboard?.feedbackEntries || []).map((fb) => (
              <div
                key={fb.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="max-w-[65ch]">
                  <p className="text-xs text-[#57534E]">
                    <span className="font-semibold text-[#1C1917]">
                      {fb.studentName}
                    </span>{' '}
                    · {fb.department} · {fb.moduleTopic} ·{' '}
                    <span className="font-mono font-semibold text-[#1E3A8A]">
                      {fb.rating}.0 / 5
                    </span>
                  </p>
                  <p className="text-sm text-[#44403C] mt-1">{fb.comments}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleDeleteEntity(
                      `/api/admin/feedback/${fb.id}`,
                      'Feedback entry removed.'
                    )
                  }
                  aria-label="Remove feedback entry"
                  className="p-2 text-[#57534E] hover:text-[#991B1B] rounded-lg hover:bg-[#FEF2F2] self-start sm:self-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 bg-white border border-[#E7E2D8] rounded-xl text-xs text-[#57534E] leading-relaxed">
            <strong className="text-[#1C1917]">Role Permissions Guide:</strong>{' '}
            <span className="font-semibold text-[#1E3A8A]">admin</span> has
            complete access to all modules, faculty directory, user roles,
            inquiries, feedback moderation, data controls, and project exports.{' '}
            <span className="font-semibold text-[#9A3412]">faculty</span> can
            manage events, calendar notices, gallery photos, clubs,
            achievements, and attendee statuses. Adding a coordinator email in
            the Faculty tab also grants faculty access automatically on sign-in.
          </div>

          <div className="bg-white border border-[#E7E2D8] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#E7E2D8] bg-[#FBF9F5] text-xs font-semibold text-[#57534E]">
                  <th className="py-3.5 px-5">User Account</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Access Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D8] text-sm">
                {(dashboard?.users || []).map((account) => {
                  const isSelf =
                    user?.email?.toLowerCase() === account.email.toLowerCase();
                  const isPrimaryAdmin =
                    account.email.toLowerCase() === 'gojosaturo1720001@gmail.com';
                  return (
                    <tr key={account.id}>
                      <td className="py-4 px-5">
                        <p className="font-semibold text-[#1C1917]">
                          {account.displayName || 'Campus Member'}
                        </p>
                        {isPrimaryAdmin && (
                          <p className="text-xs text-[#1E3A8A]">
                            Primary Administrator
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#57534E]">
                        {account.email}
                      </td>
                      <td className="py-4 px-4">
                        <select
                          aria-label={`Access role for ${account.email}`}
                          disabled={
                            updatingUserId === account.id ||
                            isSelf ||
                            isPrimaryAdmin
                          }
                          value={account.role}
                          onChange={(e) =>
                            void handleUpdateUserRole(
                              account.id,
                              e.target.value as UserRole
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] disabled:opacity-60"
                        >
                          <option value="admin">admin (Full Access)</option>
                          <option value="faculty">
                            faculty (Events, Notices &amp; Gallery)
                          </option>
                          <option value="student">student (Standard)</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
                {(dashboard?.users || []).length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-8 text-center text-sm text-[#57534E]"
                    >
                      No signed-in accounts recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {eventModalOpen && (
        <EventEditorModal
          existing={editingEvent}
          clubs={dashboard?.clubs || clubs}
          facultyCoordinators={
            dashboard?.facultyCoordinators || facultyCoordinators
          }
          galleryItems={dashboard?.galleryItems || []}
          getToken={getToken}
          onClose={() => setEventModalOpen(false)}
          onSaved={(msg) => void refreshAll(msg)}
        />
      )}

      {galleryModalOpen && (
        <GalleryPhotoModal
          existingItem={editingGalleryItem}
          onClose={() => setGalleryModalOpen(false)}
          onSaved={() => void refreshAll('Gallery updated.')}
        />
      )}

      {clubModalOpen && (
        <ClubEditorModal
          existing={editingClub}
          facultyCoordinators={dashboard?.facultyCoordinators || facultyCoordinators}
          galleryItems={dashboard?.galleryItems || []}
          getToken={getToken}
          onClose={() => setClubModalOpen(false)}
          onSaved={(msg) => void refreshAll(msg)}
        />
      )}

      {noticeModalOpen && (
        <NoticeEditorModal
          existing={editingNotice}
          getToken={getToken}
          onClose={() => setNoticeModalOpen(false)}
          onSaved={(msg) => void refreshAll(msg)}
        />
      )}

      {achievementModalOpen && (
        <AchievementEditorModal
          existing={editingAchievement}
          getToken={getToken}
          onClose={() => setAchievementModalOpen(false)}
          onSaved={(msg) => void refreshAll(msg)}
        />
      )}

      {facultyModalOpen && (
        <FacultyEditorModal
          existing={editingFaculty}
          getToken={getToken}
          onClose={() => setFacultyModalOpen(false)}
          onSaved={(msg) => void refreshAll(msg)}
        />
      )}
    </div>
  );
}
