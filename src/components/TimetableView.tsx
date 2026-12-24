import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Download,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  Subject,
  SUBJECT_COLORS,
  TimetablePreferences,
  TimetableSession,
} from '@/src/types/study';
import {
  addDaysISO,
  exportTimetableCSV,
  formatTime12h,
  formatWeekdayDate,
  getTodayISO,
} from '@/src/lib/planner';

interface TimetableViewProps {
  subjects: Subject[];
  timetable: TimetableSession[];
  preferences: TimetablePreferences;
  onUpdatePreferences: (prefs: TimetablePreferences) => void;
  onGenerate: (prefs: TimetablePreferences) => void;
  onToggleSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onAddCustomSession: (session: {
    date: string;
    startTime: string;
    durationMinutes: number;
    subjectId: string | null;
    title: string;
  }) => void;
  onAddSubject: () => void;
}

export function TimetableView({
  subjects,
  timetable,
  preferences,
  onUpdatePreferences,
  onGenerate,
  onToggleSession,
  onDeleteSession,
  onAddCustomSession,
  onAddSubject,
}: TimetableViewProps) {
  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [showAddForm, setShowAddForm] = useState(false);

  const [customTitle, setCustomTitle] = useState('');
  const [customSubjectId, setCustomSubjectId] = useState<string>('');
  const [customStart, setCustomStart] = useState('16:00');
  const [customDuration, setCustomDuration] = useState(60);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    for (let i = 0; i < preferences.horizonDays; i++) {
      dates.add(addDaysISO(todayISO, i));
    }
    for (const s of timetable) {
      dates.add(s.date);
    }
    return [...dates].sort();
  }, [todayISO, preferences.horizonDays, timetable]);

  useEffect(() => {
    if (!availableDates.includes(selectedDate) && availableDates.length > 0) {
      setSelectedDate(availableDates[0]);
    }
  }, [availableDates, selectedDate]);

  const daySessions = useMemo(
    () =>
      timetable
        .filter((s) => s.date === selectedDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timetable, selectedDate]
  );

  const dayStudyMinutes = daySessions
    .filter((s) => s.type === 'study')
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const dayCompletedMinutes = daySessions
    .filter((s) => s.type === 'study' && s.completed)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const handlePrefChange = <K extends keyof TimetablePreferences>(
    key: K,
    value: TimetablePreferences[K]
  ) => {
    onUpdatePreferences({ ...preferences, [key]: value });
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = customSubjectId ? subjectMap.get(customSubjectId) : undefined;
    const finalTitle =
      customTitle.trim() || (subject ? `${subject.name} — Custom session` : 'Focused study block');

    onAddCustomSession({
      date: selectedDate,
      startTime: customStart,
      durationMinutes: Number(customDuration) || 45,
      subjectId: customSubjectId || null,
      title: finalTitle,
    });
    setCustomTitle('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between no-print">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Daily Study Timetable
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Weighted automatically by exam urgency, subject difficulty, priority, and remaining target hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportTimetableCSV(timetable, subjects)}
            disabled={timetable.length === 0}
            className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131929] px-3.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            disabled={timetable.length === 0}
            className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131929] px-3.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>

          <button
            type="button"
            onClick={() => onGenerate(preferences)}
            disabled={subjects.length === 0}
            className="flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Generate Timetable
          </button>
        </div>
      </div>

      {/* Generator Controls */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5 no-print">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Daily Study Hours
            </span>
            <select
              value={preferences.dailyHours}
              onChange={(e) => handlePrefChange('dailyHours', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
            >
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((h) => (
                <option key={h} value={h}>
                  {h} hours / day
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Start Time
            </span>
            <input
              type="time"
              value={preferences.startTime}
              onChange={(e) => handlePrefChange('startTime', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Session Length
            </span>
            <select
              value={preferences.sessionLength}
              onChange={(e) => handlePrefChange('sessionLength', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={90}>90 minutes</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Break Length
            </span>
            <select
              value={preferences.breakLength}
              onChange={(e) => handlePrefChange('breakLength', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
            >
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={20}>20 minutes</option>
            </select>
          </label>

          <label className="space-y-1.5 col-span-2 sm:col-span-1">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Schedule Horizon
            </span>
            <select
              value={preferences.horizonDays}
              onChange={(e) => handlePrefChange('horizonDays', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
            >
              <option value={1}>Today only</option>
              <option value={3}>Next 3 days</option>
              <option value={7}>Next 7 days</option>
            </select>
          </label>
        </div>
      </section>

      {/* Day Selector Tabs */}
      {availableDates.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print" role="tablist" aria-label="Select study day">
          {availableDates.map((iso) => {
            const { weekday, label } = formatWeekdayDate(iso);
            const active = iso === selectedDate;
            const count = timetable.filter((s) => s.date === iso && s.type === 'study').length;
            return (
              <button
                key={iso}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDate(iso)}
                className={`flex flex-col items-start rounded-xl border px-4 py-2.5 text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-violet-600 bg-gradient-to-br from-violet-600 to-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] text-slate-700 dark:text-slate-300 hover:border-violet-300 dark:hover:border-violet-700'
                }`}
              >
                <span className={`text-xs font-semibold ${active ? 'text-violet-100' : 'text-slate-900 dark:text-white'}`}>
                  {weekday}
                </span>
                <span className={`mt-0.5 font-mono text-[11px] tabular-nums ${active ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                  {label} · {count} blk
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Day Schedule Card */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-slate-200/70 dark:border-slate-800/70">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {formatWeekdayDate(selectedDate).weekday} · {formatWeekdayDate(selectedDate).label}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {(dayStudyMinutes / 60).toFixed(1)}h planned · {(dayCompletedMinutes / 60).toFixed(1)}h completed
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex h-9 w-fit items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-300 hover:text-violet-700 dark:hover:border-violet-700 dark:hover:text-violet-300 transition-colors cursor-pointer no-print"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Custom Block
          </button>
        </div>

        {/* Inline Add Custom Block Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddCustom}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 px-5 py-4 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-800/70 no-print"
          >
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Session title (e.g., Review midterm sheet)"
              aria-label="Custom session title"
              className="sm:col-span-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
            />
            <select
              value={customSubjectId}
              onChange={(e) => setCustomSubjectId(e.target.value)}
              aria-label="Custom session subject"
              className="sm:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
            >
              <option value="">General study</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Start time"
              className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
            />
            <select
              value={customDuration}
              onChange={(e) => setCustomDuration(Number(e.target.value))}
              aria-label="Duration"
              className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
            >
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
            </select>
            <button
              type="submit"
              className="sm:col-span-1 flex h-[38px] items-center justify-center rounded-lg bg-violet-600 px-3 text-xs font-medium text-white hover:bg-violet-700 transition-colors cursor-pointer"
            >
              Save
            </button>
          </form>
        )}

        {/* Session Rows */}
        {subjects.length === 0 && daySessions.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CalendarClock className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600 mb-3" />
            <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Add subjects to build your timetable
            </h4>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Once you add your courses and exam dates, Cadence will automatically distribute study blocks and breaks.
            </p>
            <button
              type="button"
              onClick={onAddSubject}
              className="mt-5 h-10 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-5 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all cursor-pointer"
            >
              Add First Subject
            </button>
          </div>
        ) : daySessions.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No sessions scheduled on this day yet.
            </p>
            <button
              type="button"
              onClick={() => onGenerate(preferences)}
              className="mt-4 h-9 rounded-lg bg-violet-600 px-4 text-xs font-medium text-white hover:bg-violet-700 transition-colors cursor-pointer"
            >
              Generate Timetable
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {daySessions.map((session) => {
              const subject = session.subjectId ? subjectMap.get(session.subjectId) : undefined;
              const color = subject ? SUBJECT_COLORS[subject.color] : null;
              const isBreak = session.type === 'break';

              return (
                <div
                  key={session.id}
                  className={`flex items-center gap-4 px-5 py-4 transition-colors ${
                    isBreak
                      ? 'bg-slate-50/70 dark:bg-slate-900/35'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="w-[100px] sm:w-[138px] shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{formatTime12h(session.startTime)}</span>
                    <span className="hidden sm:inline"> – {formatTime12h(session.endTime)}</span>
                  </div>

                  {isBreak ? (
                    <div className="flex flex-1 items-center justify-between gap-3 min-w-0">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                        {session.title}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                          {session.durationMinutes} min
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(session.id)}
                          aria-label="Remove break"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer no-print"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleSession(session.id)}
                        aria-label={session.completed ? `Mark "${session.title}" incomplete` : `Complete "${session.title}"`}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                          session.completed
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-violet-500'
                        }`}
                      >
                        {session.completed && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-semibold truncate ${
                            session.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {session.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          <span className={`font-medium ${color ? color.textClass : ''}`}>
                            {subject ? `${subject.name}${subject.code ? ` (${subject.code})` : ''}` : 'General'}
                          </span>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                          <span>{session.focusLabel}</span>
                          {session.isCustom && (
                            <>
                              <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                              <span>Custom</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                          {session.durationMinutes} min
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(session.id)}
                          aria-label={`Remove "${session.title}"`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer no-print"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
