import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  ActiveView,
  Priority,
  StudyLogEntry,
  StudyTask,
  Subject,
  SUBJECT_COLORS,
  TimetableSession,
} from '@/src/types/study';
import {
  calculateStudyStreak,
  formatExamCountdown,
  formatShortDate,
  formatTime12h,
  getDaysUntil,
  getTodayISO,
} from '@/src/lib/planner';

interface OverviewViewProps {
  studentName: string;
  subjects: Subject[];
  tasks: StudyTask[];
  timetable: TimetableSession[];
  logs: StudyLogEntry[];
  onNavigate: (view: ActiveView) => void;
  onAddSubject: () => void;
  onGenerateTimetable: () => void;
  onToggleSession: (sessionId: string) => void;
  onToggleTask: (taskId: string) => void;
  onQuickAddTask: (title: string, subjectId: string | null, priority: Priority) => void;
}

export function OverviewView({
  studentName,
  subjects,
  tasks,
  timetable,
  logs,
  onNavigate,
  onAddSubject,
  onGenerateTimetable,
  onToggleSession,
  onToggleTask,
  onQuickAddTask,
}: OverviewViewProps) {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSubjectId, setQuickSubjectId] = useState<string>('');

  const todayISO = getTodayISO();
  const firstName = studentName.split(' ')[0] || 'Student';

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const upcomingSubjects = useMemo(() => {
    return [...subjects].sort((a, b) => getDaysUntil(a.examDate) - getDaysUntil(b.examDate));
  }, [subjects]);

  const nextExam = useMemo(() => {
    return upcomingSubjects.find((s) => getDaysUntil(s.examDate) >= 0) || upcomingSubjects[0] || null;
  }, [upcomingSubjects]);

  const todaySessions = useMemo(
    () => timetable.filter((s) => s.date === todayISO),
    [timetable, todayISO]
  );

  const todayStudySessions = useMemo(
    () => todaySessions.filter((s) => s.type === 'study'),
    [todaySessions]
  );

  const todayScheduledMinutes = useMemo(
    () => todayStudySessions.reduce((sum, s) => sum + s.durationMinutes, 0),
    [todayStudySessions]
  );

  const todayCompletedMinutes = useMemo(
    () => todayStudySessions.filter((s) => s.completed).reduce((sum, s) => sum + s.durationMinutes, 0),
    [todayStudySessions]
  );

  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;

  const overallReadiness = useMemo(() => {
    if (subjects.length === 0) return 0;
    const totalTarget = subjects.reduce((sum, s) => sum + Math.max(1, s.targetHours), 0);
    const totalDone = subjects.reduce(
      (sum, s) => sum + Math.min(Math.max(1, s.targetHours), s.completedHours),
      0
    );
    const hoursPct = totalTarget > 0 ? totalDone / totalTarget : 0;
    const tasksPct = totalTasks > 0 ? completedTasks / totalTasks : hoursPct;
    return Math.round((hoursPct * 0.65 + tasksPct * 0.35) * 100);
  }, [subjects, completedTasks, totalTasks]);

  const streak = useMemo(() => calculateStudyStreak(logs), [logs]);

  const priorityTasks = useMemo(() => {
    const rank: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
    return [...tasks]
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return rank[a.priority] - rank[b.priority];
      })
      .slice(0, 6);
  }, [tasks]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask(quickTitle.trim(), quickSubjectId || null, 'Medium');
    setQuickTitle('');
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Focal Hero Card */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-6 sm:p-7 overflow-hidden relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-violet-500/15 to-blue-500/15 dark:from-violet-500/20 dark:to-blue-500/15 blur-2xl"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-medium text-violet-600 dark:text-violet-400">
              Welcome back, {firstName}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
              {nextExam
                ? `${nextExam.name} exam is ${formatExamCountdown(getDaysUntil(nextExam.examDate)).toLowerCase()}.`
                : 'Build your study plan for the term ahead.'}
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {nextExam ? (
                <>
                  <span>{formatShortDate(nextExam.examDate)}</span>
                  <span className="mx-2 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <span>{nextExam.difficulty} difficulty</span>
                  <span className="mx-2 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <span>{nextExam.priority} priority</span>
                  {streak > 0 && (
                    <>
                      <span className="mx-2 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="tabular-nums">{streak}-day study streak</span>
                    </>
                  )}
                </>
              ) : (
                'Add your courses, exam dates, and priorities to generate a balanced daily timetable automatically.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={subjects.length > 0 ? onGenerateTimetable : onAddSubject}
              className="flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-5 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all duration-150 whitespace-nowrap cursor-pointer"
            >
              {subjects.length > 0 ? (
                <>
                  <RefreshCw className="h-4 w-4 shrink-0" />
                  Generate Timetable
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 shrink-0" />
                  Add First Subject
                </>
              )}
            </button>
            {subjects.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#192136] px-4 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Open Schedule
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section
        aria-label="Key study metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Upcoming Exams
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {upcomingSubjects.filter((s) => getDaysUntil(s.examDate) >= 0).length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {subjects.length} total subjects
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Study Time Today
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {(todayScheduledMinutes / 60).toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {(todayCompletedMinutes / 60).toFixed(1)}h completed
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tasks Completed
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {completedTasks}
            <span className="text-lg font-medium text-slate-400 dark:text-slate-500">
              /{totalTasks}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {Math.max(0, totalTasks - completedTasks)} remaining
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Overall Readiness
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {overallReadiness}%
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-600 transition-all duration-300"
              style={{ width: `${Math.min(100, overallReadiness)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Split Grid: Today's Schedule + Priority Tasks */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Today's Timetable Preview */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200/70 dark:border-slate-800/70">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Today&apos;s Study Plan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatShortDate(todayISO)} · {todayStudySessions.length} focused blocks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              View full timetable
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/70">
            {todaySessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <CalendarClock className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No study blocks scheduled for today
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                  Generate an automatic timetable balanced by your exam dates, difficulty, and priorities.
                </p>
                <button
                  type="button"
                  onClick={subjects.length > 0 ? onGenerateTimetable : onAddSubject}
                  className="mt-4 h-9 rounded-lg bg-violet-600 px-4 text-xs font-medium text-white hover:bg-violet-700 transition-colors cursor-pointer"
                >
                  {subjects.length > 0 ? 'Generate Today’s Plan' : 'Add a Subject'}
                </button>
              </div>
            ) : (
              todaySessions.slice(0, 7).map((session) => {
                const subject = session.subjectId ? subjectMap.get(session.subjectId) : undefined;
                const color = subject ? SUBJECT_COLORS[subject.color] : null;
                const isBreak = session.type === 'break';

                return (
                  <div
                    key={session.id}
                    className={`flex items-center gap-4 px-5 py-3.5 transition-colors ${
                      isBreak
                        ? 'bg-slate-50/70 dark:bg-slate-900/30'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="w-[82px] shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatTime12h(session.startTime)}
                    </div>

                    {isBreak ? (
                      <div className="flex-1 min-w-0 flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                          {session.title}
                        </span>
                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                          {session.durationMinutes}m
                        </span>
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
                            className={`text-sm font-medium truncate ${
                              session.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {session.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            <span className={color ? color.textClass : ''}>
                              {subject ? subject.name : 'General'}
                            </span>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                            <span>{session.focusLabel}</span>
                          </p>
                        </div>

                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {session.durationMinutes}m
                        </span>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Priority Checklist Preview */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200/70 dark:border-slate-800/70">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Study Checklist
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {tasks.filter((t) => !t.completed).length} active tasks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('checklist')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Manage all
            </button>
          </div>

          <form
            onSubmit={handleQuickAdd}
            className="flex flex-col sm:flex-row gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/70"
          >
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add a quick study task..."
              aria-label="Quick add study task"
              className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
            <div className="flex gap-2">
              {subjects.length > 0 && (
                <select
                  value={quickSubjectId}
                  onChange={(e) => setQuickSubjectId(e.target.value)}
                  aria-label="Assign task to subject"
                  className="max-w-[130px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 px-2.5 py-2 text-xs text-slate-700 dark:text-slate-200 focus:border-violet-500 focus:outline-none"
                >
                  <option value="">General</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code || s.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="submit"
                aria-label="Add task"
                className="flex h-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 px-3 text-xs font-medium text-white hover:bg-violet-700 transition-colors cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/70">
            {priorityTasks.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No tasks yet. Add your first study task above.
              </div>
            ) : (
              priorityTasks.map((task) => {
                const subject = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
                const color = subject ? SUBJECT_COLORS[subject.color] : null;
                return (
                  <div
                    key={task.id}
                    className="flex items-start gap-3 px-5 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={task.completed ? `Mark "${task.title}" active` : `Complete "${task.title}"`}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                        task.completed
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                      }`}
                    >
                      {task.completed && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium leading-snug ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className={color ? color.textClass : ''}>
                          {subject ? subject.code || subject.name : 'General'}
                        </span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                        <span>{task.priority} priority</span>
                        {task.dueDate && (
                          <>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatShortDate(task.dueDate)}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Upcoming Exam Timeline */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929]">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200/70 dark:border-slate-800/70">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Exam Timeline
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sorted by nearest exam date
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Manage subjects
          </button>
        </div>

        {upcomingSubjects.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Add subjects with exam dates to track your countdowns here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800/70">
            {upcomingSubjects.slice(0, 4).map((subject) => {
              const daysLeft = getDaysUntil(subject.examDate);
              const color = SUBJECT_COLORS[subject.color];
              const pct =
                subject.targetHours > 0
                  ? Math.min(100, Math.round((subject.completedHours / subject.targetHours) * 100))
                  : 0;
              const urgencyClass =
                daysLeft <= 3
                  ? 'text-rose-600 dark:text-rose-400'
                  : daysLeft <= 7
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-600 dark:text-slate-300';

              return (
                <div key={subject.id} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${color.textClass}`}>
                        {subject.code || 'Course'}
                      </span>
                      <span className={`font-mono text-xs font-medium tabular-nums ${urgencyClass}`}>
                        {formatExamCountdown(daysLeft)}
                      </span>
                    </div>
                    <h4 className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {subject.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatShortDate(subject.examDate)}
                      <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      {subject.difficulty}
                      <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      {subject.priority}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                      <span>{subject.completedHours.toFixed(1)} / {subject.targetHours}h</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${color.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
