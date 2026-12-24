import React, { useMemo, useState } from 'react';
import { Check, CheckSquare, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Priority, StudyTask, Subject, SUBJECT_COLORS } from '@/src/types/study';
import { formatShortDate, getTodayISO } from '@/src/lib/planner';

interface ChecklistViewProps {
  subjects: Subject[];
  tasks: StudyTask[];
  onAddTask: (task: {
    title: string;
    subjectId: string | null;
    dueDate: string;
    priority: Priority;
    estimatedMinutes: number;
  }) => void;
  onToggleTask: (taskId: string) => void;
  onUpdateTaskTitle: (taskId: string, title: string) => void;
  onDeleteTask: (taskId: string) => void;
  onClearCompleted: () => void;
}

type StatusFilter = 'All' | 'Active' | 'Completed';
type SortMode = 'priority' | 'dueDate' | 'newest';

const PRIORITY_RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };

export function ChecklistView({
  subjects,
  tasks,
  onAddTask,
  onToggleTask,
  onUpdateTaskTitle,
  onDeleteTask,
  onClearCompleted,
}: ChecklistViewProps) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [priority, setPriority] = useState<Priority>('Medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('priority');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const completedCount = tasks.filter((t) => t.completed).length;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...tasks]
      .filter((t) => {
        if (statusFilter === 'Active' && t.completed) return false;
        if (statusFilter === 'Completed' && !t.completed) return false;
        if (subjectFilter !== 'All') {
          if (subjectFilter === 'General' && t.subjectId !== null) return false;
          if (subjectFilter !== 'General' && t.subjectId !== subjectFilter) return false;
        }
        if (q && !t.title.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (sortMode === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (sortMode === 'dueDate') {
          const da = a.dueDate || '9999-99-99';
          const db = b.dueDate || '9999-99-99';
          return da.localeCompare(db);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [tasks, statusFilter, subjectFilter, searchQuery, sortMode]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      subjectId: subjectId || null,
      dueDate,
      priority,
      estimatedMinutes: Number(estimatedMinutes) || 30,
    });
    setTitle('');
  };

  const commitEdit = (taskId: string) => {
    if (editingTitle.trim()) {
      onUpdateTaskTitle(taskId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Study Task Checklist
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {completedCount} of {tasks.length} tasks completed · Incomplete tasks automatically surface in your timetable.
          </p>
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="w-fit rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131929] px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-rose-300 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear Completed ({completedCount})
          </button>
        )}
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5">
            <label className="sr-only" htmlFor="new-task-title">
              Task title
            </label>
            <input
              id="new-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What do you need to study or finish?"
              required
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            aria-label="Subject"
            className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
          >
            <option value="">General</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date"
            className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
          />

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            aria-label="Priority"
            className="lg:col-span-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-2.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
          >
            <option value="High">High</option>
            <option value="Medium">Med</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
            aria-label="Estimated duration"
            className="lg:col-span-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-2.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-violet-500 focus:outline-none tabular-nums"
          >
            <option value={15}>15m</option>
            <option value={30}>30m</option>
            <option value={45}>45m</option>
            <option value={60}>60m</option>
            <option value={90}>90m</option>
          </select>

          <button
            type="submit"
            className="lg:col-span-1 flex h-[42px] items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span className="lg:hidden">Add Task</span>
            <span className="hidden lg:inline">Add</span>
          </button>
        </div>
      </form>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 rounded-lg bg-slate-200/60 dark:bg-slate-800/70 p-1"
            role="group"
            aria-label="Filter tasks by status"
          >
            {(['All', 'Active', 'Completed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white dark:bg-[#131929] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:flex-initial sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="All">All subjects</option>
            <option value="General">General only</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Sort tasks"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="priority">Sort: Priority</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#131929] divide-y divide-slate-100 dark:divide-slate-800/70">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <CheckSquare className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {tasks.length === 0 ? 'Your checklist is empty' : 'No tasks match your current filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {tasks.length === 0
                ? 'Break your exam prep into concrete study tasks using the form above.'
                : 'Try switching status tabs or clearing the search box.'}
            </p>
          </div>
        ) : (
          filtered.map((task) => {
            const subject = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
            const color = subject ? SUBJECT_COLORS[subject.color] : null;
            const isEditing = editingId === task.id;
            const priorityTone =
              task.priority === 'High'
                ? 'text-rose-600 dark:text-rose-400'
                : task.priority === 'Medium'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400';

            return (
              <div
                key={task.id}
                className="flex items-start sm:items-center gap-3.5 px-5 py-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
                  className={`mt-0.5 sm:mt-0 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                    task.completed
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                  }`}
                >
                  {task.completed && <Check className="h-3.5 w-3.5" />}
                </button>

                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitEdit(task.id);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        autoFocus
                        className="flex-1 rounded-lg border border-violet-500 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm text-slate-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Save task title"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white hover:bg-violet-700 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel edit"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <>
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
                        <span className={`font-medium ${color ? color.textClass : ''}`}>
                          {subject ? subject.name : 'General'}
                        </span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                        <span className={priorityTone}>{task.priority} priority</span>
                        {task.dueDate && (
                          <>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                            <span className="tabular-nums">Due {formatShortDate(task.dueDate)}</span>
                          </>
                        )}
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{task.estimatedMinutes}m</span>
                      </p>
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(task.id);
                        setEditingTitle(task.title);
                      }}
                      aria-label={`Edit "${task.title}"`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
