import { useEffect, useRef, useState } from 'react';
import {
  ActiveView,
  Priority,
  StudyAppData,
  Subject,
  TimetablePreferences,
} from '@/src/types/study';
import {
  createId,
  createSeedData,
  DEFAULT_PREFERENCES,
  generateTimetable,
  getTodayISO,
} from '@/src/lib/planner';
import { loadSavedTheme, loadStudyData, saveStudyData, saveTheme } from '@/src/lib/storage';
import { Sidebar } from '@/src/components/Sidebar';
import { Header } from '@/src/components/Header';
import { OverviewView } from '@/src/components/OverviewView';
import { SubjectsView } from '@/src/components/SubjectsView';
import { TimetableView } from '@/src/components/TimetableView';
import { ChecklistView } from '@/src/components/ChecklistView';
import { ProgressView } from '@/src/components/ProgressView';
import { SubjectModal } from '@/src/components/SubjectModal';

export default function App() {
  const [data, setData] = useState<StudyAppData>(() => loadStudyData());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadSavedTheme());
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  };

  // Sync theme class on <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist app state to localStorage on every update
  useEffect(() => {
    saveStudyData(data);
  }, [data]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleUpdateProfile = (studentName: string, termLabel: string) => {
    setData((prev) => ({ ...prev, studentName, termLabel }));
    showToast('Profile updated');
  };

  const openAddSubject = () => {
    setEditingSubject(null);
    setSubjectModalOpen(true);
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = (payload: Omit<Subject, 'id'>, existingId?: string) => {
    setData((prev) => {
      const updatedSubjects = existingId
        ? prev.subjects.map((s) => (s.id === existingId ? { ...payload, id: existingId } : s))
        : [...prev.subjects, { ...payload, id: createId('sub') }];
      return {
        ...prev,
        subjects: updatedSubjects,
      };
    });
    showToast(existingId ? `Updated ${payload.name}` : `Added ${payload.name}`);
  };

  const handleDeleteSubject = (subjectId: string) => {
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
      tasks: prev.tasks.map((t) => (t.subjectId === subjectId ? { ...t, subjectId: null } : t)),
      timetable: prev.timetable.filter((sess) => sess.subjectId !== subjectId),
    }));
    showToast('Subject removed');
  };

  const handleLogStudyTime = (subjectId: string, minutes: number) => {
    const today = getTodayISO();
    const hoursToAdd = minutes / 60;
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, completedHours: Number((s.completedHours + hoursToAdd).toFixed(2)) }
          : s
      ),
      logs: [...prev.logs, { date: today, minutes, subjectId }],
    }));
    showToast(`Logged +${minutes >= 60 ? `${minutes / 60}h` : `${minutes}m`} study time`);
  };

  const handleUpdatePreferences = (preferences: TimetablePreferences) => {
    setData((prev) => ({ ...prev, preferences }));
  };

  const handleGenerateTimetable = (prefsOverride?: TimetablePreferences) => {
    const prefs = prefsOverride || data.preferences;
    if (data.subjects.length === 0) {
      openAddSubject();
      return;
    }
    setData((prev) => {
      const customSessions = prev.timetable.filter((s) => s.isCustom);
      const nextTimetable = generateTimetable(prev.subjects, prev.tasks, prefs, customSessions);
      return {
        ...prev,
        preferences: prefs,
        timetable: nextTimetable,
      };
    });
    setActiveView('timetable');
    showToast(`Generated ${prefs.horizonDays}-day study timetable`);
  };

  const handleToggleSession = (sessionId: string) => {
    const today = getTodayISO();
    setData((prev) => {
      const target = prev.timetable.find((s) => s.id === sessionId);
      if (!target || target.type === 'break') return prev;
      const nextCompleted = !target.completed;
      const deltaMinutes = nextCompleted ? target.durationMinutes : -target.durationMinutes;
      const deltaHours = deltaMinutes / 60;

      const updatedSubjects = target.subjectId
        ? prev.subjects.map((s) =>
            s.id === target.subjectId
              ? { ...s, completedHours: Math.max(0, Number((s.completedHours + deltaHours).toFixed(2))) }
              : s
          )
        : prev.subjects;

      const updatedLogs = nextCompleted
        ? [...prev.logs, { date: today, minutes: target.durationMinutes, subjectId: target.subjectId || undefined }]
        : removeLatestLogMinutes(prev.logs, target.durationMinutes, target.subjectId || undefined);

      return {
        ...prev,
        subjects: updatedSubjects,
        logs: updatedLogs,
        timetable: prev.timetable.map((s) =>
          s.id === sessionId ? { ...s, completed: nextCompleted } : s
        ),
      };
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    setData((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((s) => s.id !== sessionId),
    }));
  };

  const handleAddCustomSession = (payload: {
    date: string;
    startTime: string;
    durationMinutes: number;
    subjectId: string | null;
    title: string;
  }) => {
    const [h, m] = payload.startTime.split(':').map(Number);
    const totalStart = (isNaN(h) ? 16 : h) * 60 + (isNaN(m) ? 0 : m);
    const totalEnd = (totalStart + payload.durationMinutes) % 1440;
    const endTime = `${String(Math.floor(totalEnd / 60)).padStart(2, '0')}:${String(totalEnd % 60).padStart(2, '0')}`;

    setData((prev) => ({
      ...prev,
      timetable: [
        ...prev.timetable,
        {
          id: createId('cust'),
          date: payload.date,
          startTime: payload.startTime,
          endTime,
          durationMinutes: payload.durationMinutes,
          type: 'study' as const,
          subjectId: payload.subjectId,
          title: payload.title,
          focusLabel: 'Custom block',
          completed: false,
          isCustom: true,
        },
      ].sort((a, b) => (a.date !== b.date ? a.date.localeCompare(b.date) : a.startTime.localeCompare(b.startTime))),
    }));
    showToast('Custom study block added');
  };

  const handleAddTask = (payload: {
    title: string;
    subjectId: string | null;
    dueDate: string;
    priority: Priority;
    estimatedMinutes: number;
  }) => {
    setData((prev) => ({
      ...prev,
      tasks: [
        {
          id: createId('tsk'),
          title: payload.title,
          subjectId: payload.subjectId,
          dueDate: payload.dueDate,
          priority: payload.priority,
          estimatedMinutes: payload.estimatedMinutes,
          completed: false,
          createdAt: getTodayISO(),
        },
        ...prev.tasks,
      ],
    }));
    showToast('Task added to checklist');
  };

  const handleQuickAddTask = (title: string, subjectId: string | null, priority: Priority) => {
    handleAddTask({
      title,
      subjectId,
      dueDate: getTodayISO(),
      priority,
      estimatedMinutes: 30,
    });
  };

  const handleToggleTask = (taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const handleUpdateTaskTitle = (taskId: string, title: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, title } : t)),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleClearCompletedTasks = () => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
    }));
    showToast('Cleared completed tasks');
  };

  const handleResetSampleData = () => {
    setData(createSeedData());
    showToast('Sample study plan loaded');
  };

  const handleClearAllData = () => {
    setData({
      studentName: data.studentName || 'Student',
      termLabel: data.termLabel || 'Current Term',
      subjects: [],
      tasks: [],
      timetable: [],
      preferences: { ...DEFAULT_PREFERENCES },
      logs: [],
    });
    showToast('All study data cleared');
  };

  const openTaskCount = data.tasks.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen bg-[#F8F8FC] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F1F5F9]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        studentName={data.studentName}
        termLabel={data.termLabel}
        onUpdateProfile={handleUpdateProfile}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        openTaskCount={openTaskCount}
        subjectCount={data.subjects.length}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <Header
          activeView={activeView}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onAddSubject={openAddSubject}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeView === 'overview' && (
            <OverviewView
              studentName={data.studentName}
              subjects={data.subjects}
              tasks={data.tasks}
              timetable={data.timetable}
              logs={data.logs}
              onNavigate={setActiveView}
              onAddSubject={openAddSubject}
              onGenerateTimetable={() => handleGenerateTimetable()}
              onToggleSession={handleToggleSession}
              onToggleTask={handleToggleTask}
              onQuickAddTask={handleQuickAddTask}
            />
          )}

          {activeView === 'subjects' && (
            <SubjectsView
              subjects={data.subjects}
              tasks={data.tasks}
              onAddSubject={openAddSubject}
              onEditSubject={openEditSubject}
              onDeleteSubject={handleDeleteSubject}
              onLogStudyTime={handleLogStudyTime}
            />
          )}

          {activeView === 'timetable' && (
            <TimetableView
              subjects={data.subjects}
              timetable={data.timetable}
              preferences={data.preferences}
              onUpdatePreferences={handleUpdatePreferences}
              onGenerate={handleGenerateTimetable}
              onToggleSession={handleToggleSession}
              onDeleteSession={handleDeleteSession}
              onAddCustomSession={handleAddCustomSession}
              onAddSubject={openAddSubject}
            />
          )}

          {activeView === 'checklist' && (
            <ChecklistView
              subjects={data.subjects}
              tasks={data.tasks}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onUpdateTaskTitle={handleUpdateTaskTitle}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompletedTasks}
            />
          )}

          {activeView === 'progress' && (
            <ProgressView
              data={data}
              subjects={data.subjects}
              tasks={data.tasks}
              logs={data.logs}
              onLogStudyTime={handleLogStudyTime}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
            />
          )}
        </main>
      </div>

      <SubjectModal
        open={subjectModalOpen}
        editingSubject={editingSubject}
        onClose={() => setSubjectModalOpen(false)}
        onSave={handleSaveSubject}
      />

      {/* Lightweight Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-white px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 shadow-lg animate-view-in no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function removeLatestLogMinutes<T extends { minutes: number; subjectId?: string }>(
  logs: T[],
  minutes: number,
  subjectId?: string
): T[] {
  const idx = [...logs]
    .reverse()
    .findIndex((entry) => entry.minutes === minutes && entry.subjectId === subjectId);
  if (idx === -1) return logs;
  const realIndex = logs.length - 1 - idx;
  return logs.filter((_, i) => i !== realIndex);
}
