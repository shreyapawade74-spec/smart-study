import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Difficulty,
  Priority,
  Subject,
  SUBJECT_COLOR_LIST,
  SubjectColorKey,
} from '@/src/types/study';
import { addDaysISO, getTodayISO } from '@/src/lib/planner';

interface SubjectModalProps {
  open: boolean;
  editingSubject: Subject | null;
  onClose: () => void;
  onSave: (subject: Omit<Subject, 'id'>, existingId?: string) => void;
}

export function SubjectModal({ open, editingSubject, onClose, onSave }: SubjectModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [examDate, setExamDate] = useState(addDaysISO(getTodayISO(), 10));
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [priority, setPriority] = useState<Priority>('High');
  const [targetHours, setTargetHours] = useState(12);
  const [completedHours, setCompletedHours] = useState(0);
  const [color, setColor] = useState<SubjectColorKey>('violet');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingSubject) {
      setName(editingSubject.name);
      setCode(editingSubject.code);
      setExamDate(editingSubject.examDate);
      setDifficulty(editingSubject.difficulty);
      setPriority(editingSubject.priority);
      setTargetHours(editingSubject.targetHours);
      setCompletedHours(editingSubject.completedHours);
      setColor(editingSubject.color);
      setNotes(editingSubject.notes || '');
    } else {
      setName('');
      setCode('');
      setExamDate(addDaysISO(getTodayISO(), 10));
      setDifficulty('Medium');
      setPriority('High');
      setTargetHours(12);
      setCompletedHours(0);
      setColor('violet');
      setNotes('');
    }
  }, [open, editingSubject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        code: code.trim(),
        examDate,
        difficulty,
        priority,
        targetHours: Math.max(1, Number(targetHours) || 1),
        completedHours: Math.max(0, Number(completedHours) || 0),
        color,
        notes: notes.trim(),
      },
      editingSubject?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-slate-800/70">
          <h2 id="subject-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {editingSubject ? 'Edit Subject' : 'Add New Subject'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="sm:col-span-2 space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Subject Name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Organic Chemistry"
                required
                autoFocus
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Course Code
              </span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CHEM 210"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Exam Date
              </span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Target Hours
              </span>
              <input
                type="number"
                min={1}
                max={200}
                step={0.5}
                value={targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none tabular-nums"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Completed Hours
              </span>
              <input
                type="number"
                min={0}
                max={200}
                step={0.5}
                value={completedHours}
                onChange={(e) => setCompletedHours(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Difficulty
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
                {(['Easy', 'Medium', 'Hard'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                      difficulty === level
                        ? 'bg-white dark:bg-[#131929] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Priority
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
                {(['Low', 'Medium', 'High'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                      priority === level
                        ? 'bg-white dark:bg-[#131929] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Accent Color
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {SUBJECT_COLOR_LIST.map((swatch) => {
                const selected = color === swatch.key;
                return (
                  <button
                    key={swatch.key}
                    type="button"
                    onClick={() => setColor(swatch.key)}
                    aria-label={`${swatch.label} color`}
                    aria-pressed={selected}
                    className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                    }`}
                  >
                    <span className={`h-3 w-3 rounded-full ${swatch.dotClass}`} />
                    {swatch.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Key Topics or Notes (optional)
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Chapters to review, exam format, formula sheets..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none resize-none"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/70">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-5 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all cursor-pointer"
            >
              {editingSubject ? 'Save Changes' : 'Add Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
