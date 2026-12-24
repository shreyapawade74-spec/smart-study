import { useMemo, useState } from 'react';
import { Download, RotateCcw, Trash2 } from 'lucide-react';
import { StudyAppData, StudyLogEntry, StudyTask, Subject, SUBJECT_COLORS } from '@/src/types/study';
import {
  addDaysISO,
  calculateStudyStreak,
  formatExamCountdown,
  getDaysUntil,
  getTodayISO,
} from '@/src/lib/planner';

interface ProgressViewProps {
  data: StudyAppData;
  subjects: Subject[];
  tasks: StudyTask[];
  logs: StudyLogEntry[];
  onLogStudyTime: (subjectId: string, minutes: number) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

export function ProgressView({
  data,
  subjects,
  tasks,
  logs,
  onLogStudyTime,
  onResetSampleData,
  onClearAllData,
}: ProgressViewProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const todayISO = getTodayISO();

  const totalTargetHours = useMemo(
    () => subjects.reduce((sum, s) => sum + Math.max(0, s.targetHours), 0),
    [subjects]
  );

  const totalCompletedHours = useMemo(
    () => subjects.reduce((sum, s) => sum + Math.max(0, s.completedHours), 0),
    [subjects]
  );

  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;

  const overallReadiness = useMemo(() => {
    if (subjects.length === 0 && totalTasks === 0) return 0;
    const hoursPct = totalTargetHours > 0 ? Math.min(1, totalCompletedHours / totalTargetHours) : 0;
    const tasksPct = totalTasks > 0 ? completedTasks / totalTasks : hoursPct;
    return Math.round((hoursPct * 0.65 + tasksPct * 0.35) * 100);
  }, [subjects.length, totalTargetHours, totalCompletedHours, completedTasks, totalTasks]);

  const streak = useMemo(() => calculateStudyStreak(logs), [logs]);

  const last7Days = useMemo(() => {
    const minutesByDate: Record<string, number> = {};
    for (const entry of logs) {
      minutesByDate[entry.date] = (minutesByDate[entry.date] || 0) + entry.minutes;
    }

    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(todayISO, i - 6);
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const minutes = minutesByDate[iso] || 0;
      return {
        iso,
        weekday: iso === todayISO ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' }),
        dateLabel: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        minutes,
        hours: Number((minutes / 60).toFixed(1)),
      };
    });
  }, [logs, todayISO]);

  const maxDayMinutes = Math.max(120, ...last7Days.map((d) => d.minutes));
  const weeklyHoursTotal = (last7Days.reduce((sum, d) => sum + d.minutes, 0) / 60).toFixed(1);

  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, overallReadiness) / 100);

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-study-backup-${todayISO}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Progress Tracker
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track logged study hours, task completion, and exam readiness across every course.
        </p>
      </div>

      {/* Top Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Readiness Gauge Card */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Overall Readiness
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Weighted 65% study hours · 35% completed tasks
            </p>
          </div>

          <div className="my-6 flex items-center justify-center">
            <div className="relative h-40 w-40">
              <svg className="h-40 w-40 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                <defs>
                  <linearGradient id="cadenceRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#7C3AED" />
                    <stop offset="100%" stopColor="#2563EB" />
                  </linearGradient>
                </defs>
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  stroke="url(#cadenceRingGrad)"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {overallReadiness}%
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">ready</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/70 text-center">
            <div>
              <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                {totalCompletedHours.toFixed(1)}h
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Logged</p>
            </div>
            <div>
              <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                {completedTasks}/{totalTasks}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Tasks</p>
            </div>
            <div>
              <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                {streak}d
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Streak</p>
            </div>
          </div>
        </section>

        {/* Weekly Study Hours Bar Chart */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Last 7 Days
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed sessions and logged study blocks
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {weeklyHoursTotal}h
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">total</p>
            </div>
          </div>

          <div
            className="mt-8 grid grid-cols-7 gap-2 sm:gap-4 items-end h-52"
            role="img"
            aria-label={`Weekly study hours totaling ${weeklyHoursTotal} hours`}
          >
            {last7Days.map((day) => {
              const heightPct = day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxDayMinutes) * 100)) : 3;
              const isToday = day.iso === todayISO;
              const isHovered = hoveredDay === day.iso;

              return (
                <div
                  key={day.iso}
                  onMouseEnter={() => setHoveredDay(day.iso)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="flex flex-col items-center justify-end h-full group"
                >
                  <span
                    className={`mb-2 font-mono text-[11px] tabular-nums transition-opacity ${
                      isHovered || isToday
                        ? 'opacity-100 text-slate-900 dark:text-white font-semibold'
                        : 'opacity-0 sm:opacity-70 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.hours > 0 ? `${day.hours}h` : '0h'}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-lg transition-all duration-200 ${
                        day.minutes === 0
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : isToday
                            ? 'bg-gradient-to-t from-violet-600 to-blue-500'
                            : 'bg-violet-500/75 group-hover:bg-violet-600 dark:bg-violet-500/60 dark:group-hover:bg-violet-400'
                      }`}
                    />
                  </div>
                  <span
                    className={`mt-2.5 text-xs whitespace-nowrap ${
                      isToday
                        ? 'font-semibold text-violet-600 dark:text-violet-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.weekday}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Subject-by-Subject Breakdown Table */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/70 dark:border-slate-800/70">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Subject Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Log extra study time directly or review remaining exam targets
          </p>
        </div>

        {subjects.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Add subjects to monitor individual progress and exam readiness.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200/70 dark:border-slate-800/70 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Subject</th>
                  <th className="py-3 px-4">Exam</th>
                  <th className="py-3 px-4">Tasks</th>
                  <th className="py-3 px-4 text-right">Hours Logged</th>
                  <th className="py-3 px-4 w-44">Progress</th>
                  <th className="py-3 px-5 text-right">Quick Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {subjects.map((subject) => {
                  const color = SUBJECT_COLORS[subject.color];
                  const subTasks = tasks.filter((t) => t.subjectId === subject.id);
                  const subDone = subTasks.filter((t) => t.completed).length;
                  const pct =
                    subject.targetHours > 0
                      ? Math.min(100, Math.round((subject.completedHours / subject.targetHours) * 100))
                      : 0;
                  const daysLeft = getDaysUntil(subject.examDate);

                  return (
                    <tr
                      key={subject.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {subject.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className={color.textClass}>{subject.code || 'Course'}</span>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                          <span>{subject.difficulty}</span>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                          <span>{subject.priority} priority</span>
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatExamCountdown(daysLeft)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {subDone}/{subTasks.length}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {subject.completedHours.toFixed(1)} / {subject.targetHours}h
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 flex-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${color.barClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLogStudyTime(subject.id, 30)}
                            className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors cursor-pointer"
                          >
                            +30m
                          </button>
                          <button
                            type="button"
                            onClick={() => onLogStudyTime(subject.id, 60)}
                            className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
                          >
                            +1h
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Local Data Management */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Saved in Browser Storage
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All subjects, exam dates, tasks, and timetables save automatically to localStorage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportBackup}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup
          </button>

          <button
            type="button"
            onClick={onResetSampleData}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Load Sample Data
          </button>

          {confirmClearAll ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearAll(false);
                }}
                className="h-9 rounded-lg bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirm Clear
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 px-3.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
