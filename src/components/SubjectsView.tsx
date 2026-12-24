import { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Priority, StudyTask, Subject, SUBJECT_COLORS } from '@/src/types/study';
import { formatExamCountdown, formatShortDate, getDaysUntil } from '@/src/lib/planner';

interface SubjectsViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  onAddSubject: () => void;
  onEditSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
  onLogStudyTime: (subjectId: string, minutes: number) => void;
}

type SortKey = 'examDate' | 'priority' | 'difficulty' | 'name';

const PRIORITY_RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
const DIFFICULTY_RANK = { Hard: 0, Medium: 1, Easy: 2 };

export function SubjectsView({
  subjects,
  tasks,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onLogStudyTime,
}: SubjectsViewProps) {
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'All' | Priority>('All');
  const [sortBy, setSortBy] = useState<SortKey>('examDate');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const taskCounts = useMemo(() => {
    const map: Record<string, { total: number; done: number }> = {};
    for (const t of tasks) {
      if (!t.subjectId) continue;
      if (!map[t.subjectId]) map[t.subjectId] = { total: 0, done: 0 };
      map[t.subjectId].total += 1;
      if (t.completed) map[t.subjectId].done += 1;
    }
    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...subjects]
      .filter((s) => {
        if (priorityFilter !== 'All' && s.priority !== priorityFilter) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          (s.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'examDate') return getDaysUntil(a.examDate) - getDaysUntil(b.examDate);
        if (sortBy === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (sortBy === 'difficulty') return DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
        return a.name.localeCompare(b.name);
      });
  }, [subjects, query, priorityFilter, sortBy]);

  return (
    <div className="space-y-6 animate-view-in">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Your Subjects
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage exam dates, difficulty, and priority to steer your automatic study timetable.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddSubject}
          className="flex h-10 w-fit items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Subject
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subjects..."
              aria-label="Search subjects"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div
            className="flex items-center gap-1 rounded-lg bg-slate-200/60 dark:bg-slate-800/70 p-1"
            role="group"
            aria-label="Filter subjects by priority"
          >
            {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriorityFilter(level)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  priorityFilter === level
                    ? 'bg-white dark:bg-[#131929] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="examDate">Exam Date</option>
            <option value="priority">Priority</option>
            <option value="difficulty">Difficulty</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </label>
      </div>

      {/* Subject Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#131929]/60 px-6 py-16 text-center">
          <BookOpen className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {subjects.length === 0 ? 'No subjects added yet' : 'No matching subjects'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {subjects.length === 0
              ? 'Add your first course with an exam date, difficulty, and priority to unlock smart scheduling.'
              : 'Try adjusting your search or priority filter.'}
          </p>
          {subjects.length === 0 && (
            <button
              type="button"
              onClick={onAddSubject}
              className="mt-5 h-10 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-5 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all cursor-pointer"
            >
              Add First Subject
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((subject) => {
            const color = SUBJECT_COLORS[subject.color];
            const daysLeft = getDaysUntil(subject.examDate);
            const pct =
              subject.targetHours > 0
                ? Math.min(100, Math.round((subject.completedHours / subject.targetHours) * 100))
                : 0;
            const counts = taskCounts[subject.id] || { total: 0, done: 0 };
            const isConfirming = confirmDeleteId === subject.id;

            const urgencyClass =
              daysLeft <= 3
                ? 'text-rose-600 dark:text-rose-400'
                : daysLeft <= 7
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400';

            return (
              <article
                key={subject.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5"
              >
                <div>
                  {/* Quiet metadata top line — zero pills */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold ${color.textClass}`}>
                      {subject.code || 'Course'}
                    </span>
                    <span className={`font-mono font-medium tabular-nums ${urgencyClass}`}>
                      {formatExamCountdown(daysLeft)}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                    {subject.name}
                  </h3>

                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>Exam {formatShortDate(subject.examDate)}</span>
                    <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span>{subject.difficulty} difficulty</span>
                    <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span>{subject.priority} priority</span>
                  </p>

                  {subject.notes && (
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {subject.notes}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/70 space-y-4">
                  {/* Progress */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        {subject.completedHours.toFixed(1)} / {subject.targetHours}h studied
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {counts.done}/{counts.total} tasks · {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${color.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  {isConfirming ? (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        Delete this subject?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSubject(subject.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onLogStudyTime(subject.id, 30)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-300 hover:text-violet-700 dark:hover:border-violet-700 dark:hover:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        +30m Logged
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditSubject(subject)}
                          aria-label={`Edit ${subject.name}`}
                          title="Edit subject"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(subject.id)}
                          aria-label={`Delete ${subject.name}`}
                          title="Delete subject"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
