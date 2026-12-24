import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { ActiveView } from '@/src/types/study';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  studentName: string;
  termLabel: string;
  onUpdateProfile: (name: string, term: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  openTaskCount: number;
  subjectCount: number;
}

const NAV_ITEMS: Array<{ id: ActiveView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'timetable', label: 'Timetable', icon: CalendarClock },
  { id: 'checklist', label: 'Checklist', icon: CheckSquare },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
];

export function Sidebar({
  activeView,
  onSelectView,
  studentName,
  termLabel,
  onUpdateProfile,
  mobileOpen,
  onCloseMobile,
  openTaskCount,
  subjectCount,
}: SidebarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameDraft, setNameDraft] = useState(studentName);
  const [termDraft, setTermDraft] = useState(termLabel);

  const initials = studentName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'ST';

  const startEdit = () => {
    setNameDraft(studentName);
    setTermDraft(termLabel);
    setEditingProfile(true);
  };

  const commitEdit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = nameDraft.trim() || 'Student';
    const cleanTerm = termDraft.trim() || 'Current Term';
    onUpdateProfile(cleanName, cleanTerm);
    setEditingProfile(false);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#101626] border-r border-slate-200/80 dark:border-slate-800/80">
      <div>
        {/* Brand Header */}
        <div className="flex h-[60px] items-center justify-between px-5 border-b border-slate-200/70 dark:border-slate-800/70">
          <button
            type="button"
            onClick={() => {
              onSelectView('overview');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white shrink-0">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="7" height="16" rx="2" fill="currentColor" fillOpacity="0.95" />
                <rect x="13" y="4" width="8" height="7" rx="2" fill="currentColor" fillOpacity="0.7" />
                <rect x="13" y="13" width="8" height="7" rx="2" fill="currentColor" fillOpacity="0.95" />
              </svg>
            </span>
            <span className="font-display text-[19px] font-bold tracking-tight text-slate-900 dark:text-white">
              Cadence
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-5 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const count =
              item.id === 'checklist' && openTaskCount > 0
                ? openTaskCount
                : item.id === 'subjects' && subjectCount > 0
                  ? subjectCount
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/12 to-blue-600/10 text-violet-700 dark:from-violet-500/20 dark:to-blue-500/15 dark:text-violet-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-violet-600 dark:text-violet-400'
                        : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {count !== null && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive
                        ? 'text-violet-700 dark:text-violet-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Student Profile Footer */}
      <div className="border-t border-slate-200/70 dark:border-slate-800/70 p-4">
        {editingProfile ? (
          <form onSubmit={commitEdit} className="space-y-2.5">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Your name"
              aria-label="Student name"
              autoFocus
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
            />
            <input
              type="text"
              value={termDraft}
              onChange={(e) => setTermDraft(e.target.value)}
              placeholder="Term (e.g. Spring Finals)"
              aria-label="Academic term"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:border-violet-500 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-700 transition-colors cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center text-white text-xs font-semibold">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/student_avatar_portrait_1798137127672.jpg"
                  alt={studentName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {studentName}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {termLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={startEdit}
              aria-label="Edit student profile"
              title="Edit name and term"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {navContent}
      </aside>

      {/* Mobile slide-out drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
