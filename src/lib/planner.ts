import {
  Difficulty,
  Priority,
  StudyAppData,
  StudyLogEntry,
  StudyTask,
  Subject,
  TimetablePreferences,
  TimetableSession,
} from '@/src/types/study';

export const DEFAULT_PREFERENCES: TimetablePreferences = {
  dailyHours: 5,
  startTime: '09:00',
  sessionLength: 60,
  breakLength: 15,
  horizonDays: 7,
};

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getTodayISO(): string {
  const d = new Date();
  return toISODate(d);
}

export function toISODate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function getDaysUntil(targetISO: string): number {
  if (!targetISO) return 999;
  const todayStr = getTodayISO();
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const [ey, em, ed] = targetISO.split('-').map(Number);
  const today = new Date(ty, tm - 1, td);
  const target = new Date(ey, em - 1, ed);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatExamCountdown(days: number): string {
  if (days < 0) return `${Math.abs(days)}d ago`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return 'No date';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekdayDate(iso: string): { weekday: string; label: string } {
  const today = getTodayISO();
  const tomorrow = addDaysISO(today, 1);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (iso === today) return { weekday: 'Today', label };
  if (iso === tomorrow) return { weekday: 'Tomorrow', label };
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
    label,
  };
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function minutesToTime24(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function time24ToMinutes(time24: string): number {
  const [h, m] = time24.split(':').map(Number);
  return (isNaN(h) ? 9 : h) * 60 + (isNaN(m) ? 0 : m);
}

const DIFFICULTY_WEIGHT: Record<Difficulty, number> = {
  Easy: 0.85,
  Medium: 1.2,
  Hard: 1.65,
};

const PRIORITY_WEIGHT: Record<Priority, number> = {
  Low: 0.75,
  Medium: 1.15,
  High: 1.6,
};

const FOCUS_PROMPTS_BY_DIFFICULTY: Record<Difficulty, string[]> = {
  Hard: [
    'Deep concept mastery',
    'Problem-solving drills',
    'Past exam questions',
    'Weak-area review',
    'Formula & proof recall',
  ],
  Medium: [
    'Active recall session',
    'Practice set & checks',
    'Lecture synthesis',
    'Worked examples',
    'Summary sheet review',
  ],
  Easy: [
    'Flashcard sweep',
    'Notes condensation',
    'Quick quiz check',
    'Key terms recap',
  ],
};

function computeSubjectUrgencyWeight(subject: Subject, dayOffset: number): number {
  const daysLeft = getDaysUntil(subject.examDate) - dayOffset;
  // Ignore subjects whose exam already passed before this day unless no active ones exist
  if (daysLeft < 0) return 0;

  // Higher urgency as exam date nears (capped smoothly)
  const urgency = daysLeft === 0 ? 4.2 : 1 + 14 / Math.max(daysLeft, 1);
  const remainingRatio =
    subject.targetHours > 0
      ? Math.max(0.25, (subject.targetHours - subject.completedHours) / subject.targetHours)
      : 0.6;

  return urgency * DIFFICULTY_WEIGHT[subject.difficulty] * PRIORITY_WEIGHT[subject.priority] * remainingRatio;
}

export function generateTimetable(
  subjects: Subject[],
  tasks: StudyTask[],
  prefs: TimetablePreferences,
  existingCustomSessions: TimetableSession[] = []
): TimetableSession[] {
  const today = getTodayISO();
  const customOnly = existingCustomSessions.filter((s) => s.isCustom);

  if (subjects.length === 0) {
    return customOnly;
  }

  const generated: TimetableSession[] = [];
  const totalDailyMinutes = Math.max(60, Math.round(prefs.dailyHours * 60));
  const blockLen = Math.max(25, Math.min(120, prefs.sessionLength));
  const breakLen = Math.max(5, Math.min(30, prefs.breakLength));
  const startBase = time24ToMinutes(prefs.startTime);

  // Track rotation index for focus labels and task suggestions
  const focusCounters: Record<string, number> = {};
  const openTasksBySubject: Record<string, StudyTask[]> = {};
  for (const t of tasks) {
    if (!t.completed && t.subjectId) {
      if (!openTasksBySubject[t.subjectId]) openTasksBySubject[t.subjectId] = [];
      openTasksBySubject[t.subjectId].push(t);
    }
  }

  // Track allocated minutes across the horizon so subjects remain balanced
  const allocatedMinutes: Record<string, number> = {};
  subjects.forEach((s) => {
    allocatedMinutes[s.id] = 0;
  });

  for (let dayOffset = 0; dayOffset < prefs.horizonDays; dayOffset++) {
    const dateISO = addDaysISO(today, dayOffset);
    let cursor = startBase;
    let studyMinutesScheduled = 0;
    let lastSubjectId: string | null = null;
    let consecutiveSame = 0;

    // Candidate subjects with exams on or after this day
    let candidates = subjects.filter((s) => getDaysUntil(s.examDate) - dayOffset >= 0);
    if (candidates.length === 0) {
      // Fallback if all exam dates are in the past: still allow reviewing all subjects
      candidates = [...subjects];
    }

    while (studyMinutesScheduled + 25 <= totalDailyMinutes) {
      const remaining = totalDailyMinutes - studyMinutesScheduled;
      const duration = remaining < blockLen + 15 && remaining >= 25 ? remaining : Math.min(blockLen, remaining);

      // Score each candidate dynamically considering fatigue & cumulative balance
      let bestSubject = candidates[0];
      let bestScore = -Infinity;

      for (const s of candidates) {
        const baseWeight = computeSubjectUrgencyWeight(s, dayOffset) || 0.5;
        const fatiguePenalty =
          s.id === lastSubjectId && candidates.length > 1
            ? consecutiveSame >= 1
              ? 0.25
              : 0.55
            : 1;
        const balanceFactor = 1 / (1 + (allocatedMinutes[s.id] || 0) / 180);
        const score = baseWeight * fatiguePenalty * balanceFactor;

        if (score > bestScore) {
          bestScore = score;
          bestSubject = s;
        }
      }

      const idx = focusCounters[bestSubject.id] ?? 0;
      focusCounters[bestSubject.id] = idx + 1;

      // Pick a linked incomplete task title if available, otherwise a smart focus label
      const subjectTasks = openTasksBySubject[bestSubject.id] || [];
      const linkedTask = subjectTasks.length > 0 ? subjectTasks[idx % subjectTasks.length] : null;
      const focusList = FOCUS_PROMPTS_BY_DIFFICULTY[bestSubject.difficulty];
      const focusLabel = focusList[idx % focusList.length];

      const startTime = minutesToTime24(cursor);
      const endTime = minutesToTime24(cursor + duration);

      generated.push({
        id: createId('sess'),
        date: dateISO,
        startTime,
        endTime,
        durationMinutes: duration,
        type: 'study',
        subjectId: bestSubject.id,
        title: linkedTask ? linkedTask.title : `${bestSubject.name} — ${focusLabel}`,
        focusLabel,
        completed: false,
      });

      cursor += duration;
      studyMinutesScheduled += duration;
      allocatedMinutes[bestSubject.id] = (allocatedMinutes[bestSubject.id] || 0) + duration;

      if (bestSubject.id === lastSubjectId) {
        consecutiveSame += 1;
      } else {
        lastSubjectId = bestSubject.id;
        consecutiveSame = 1;
      }

      // Add a restorative break block if another study block follows
      if (studyMinutesScheduled + 25 <= totalDailyMinutes) {
        const breakStart = minutesToTime24(cursor);
        const breakEnd = minutesToTime24(cursor + breakLen);
        generated.push({
          id: createId('brk'),
          date: dateISO,
          startTime: breakStart,
          endTime: breakEnd,
          durationMinutes: breakLen,
          type: 'break',
          subjectId: null,
          title: breakLen >= 15 ? 'Stretch & recharge break' : 'Short reset break',
          focusLabel: 'Break',
          completed: false,
        });
        cursor += breakLen;
      }
    }
  }

  return [...generated, ...customOnly].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.startTime.localeCompare(b.startTime);
  });
}

export function calculateStudyStreak(logs: StudyLogEntry[]): number {
  const activeDates = new Set(logs.filter((l) => l.minutes > 0).map((l) => l.date));
  if (activeDates.size === 0) return 0;

  let streak = 0;
  const today = getTodayISO();
  let checkDate = activeDates.has(today) ? today : addDaysISO(today, -1);

  while (activeDates.has(checkDate)) {
    streak += 1;
    checkDate = addDaysISO(checkDate, -1);
  }
  return streak;
}

export function exportTimetableCSV(sessions: TimetableSession[], subjects: Subject[]): void {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const rows = [
    ['Date', 'Start Time', 'End Time', 'Duration (min)', 'Type', 'Subject', 'Focus / Title', 'Completed'],
    ...sessions.map((s) => {
      const sub = s.subjectId ? subjectMap.get(s.subjectId) : undefined;
      return [
        s.date,
        formatTime12h(s.startTime),
        formatTime12h(s.endTime),
        String(s.durationMinutes),
        s.type === 'break' ? 'Break' : 'Study',
        sub ? `${sub.name}${sub.code ? ` (${sub.code})` : ''}` : '—',
        s.title,
        s.completed ? 'Yes' : 'No',
      ];
    }),
  ];

  const csvContent = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cadence-study-timetable-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function createSeedData(): StudyAppData {
  const today = getTodayISO();

  const subjects: Subject[] = [
    {
      id: 'sub_dsa',
      name: 'Data Structures & Algorithms',
      code: 'CS 204',
      examDate: addDaysISO(today, 5),
      difficulty: 'Hard',
      priority: 'High',
      targetHours: 18,
      completedHours: 11.5,
      color: 'violet',
      notes: 'Focus on graph traversals, dynamic programming, and Big-O proofs.',
    },
    {
      id: 'sub_linalg',
      name: 'Linear Algebra',
      code: 'MATH 221',
      examDate: addDaysISO(today, 9),
      difficulty: 'Hard',
      priority: 'High',
      targetHours: 14,
      completedHours: 6,
      color: 'indigo',
      notes: 'Review eigenvalues, orthogonality, and SVD applications.',
    },
    {
      id: 'sub_physics',
      name: 'Modern Physics',
      code: 'PHYS 180',
      examDate: addDaysISO(today, 14),
      difficulty: 'Medium',
      priority: 'Medium',
      targetHours: 12,
      completedHours: 7,
      color: 'blue',
      notes: 'Wave-particle duality, photoelectric effect, and basic quantum wells.',
    },
    {
      id: 'sub_econ',
      name: 'Macroeconomics',
      code: 'ECON 102',
      examDate: addDaysISO(today, 20),
      difficulty: 'Easy',
      priority: 'Low',
      targetHours: 8,
      completedHours: 5.5,
      color: 'sky',
      notes: 'Monetary policy multipliers, IS-LM model, and inflation curves.',
    },
  ];

  const tasks: StudyTask[] = [
    {
      id: 'tsk_1',
      title: 'Solve 5 Dijkstra & BFS practice problems',
      subjectId: 'sub_dsa',
      dueDate: addDaysISO(today, 1),
      priority: 'High',
      estimatedMinutes: 60,
      completed: false,
      createdAt: today,
    },
    {
      id: 'tsk_2',
      title: 'Complete eigenvalue proof worksheet',
      subjectId: 'sub_linalg',
      dueDate: addDaysISO(today, 2),
      priority: 'High',
      estimatedMinutes: 45,
      completed: false,
      createdAt: today,
    },
    {
      id: 'tsk_3',
      title: 'Review dynamic programming recurrence notes',
      subjectId: 'sub_dsa',
      dueDate: today,
      priority: 'High',
      estimatedMinutes: 40,
      completed: true,
      createdAt: addDaysISO(today, -1),
    },
    {
      id: 'tsk_4',
      title: 'Summarize Ch. 7 photoelectric effect formulas',
      subjectId: 'sub_physics',
      dueDate: addDaysISO(today, 4),
      priority: 'Medium',
      estimatedMinutes: 35,
      completed: false,
      createdAt: today,
    },
    {
      id: 'tsk_5',
      title: 'Draft flashcards for monetary policy tools',
      subjectId: 'sub_econ',
      dueDate: addDaysISO(today, 6),
      priority: 'Low',
      estimatedMinutes: 30,
      completed: false,
      createdAt: today,
    },
    {
      id: 'tsk_6',
      title: 'Finish Problem Set 4 orthogonality exercises',
      subjectId: 'sub_linalg',
      dueDate: addDaysISO(today, -1),
      priority: 'Medium',
      estimatedMinutes: 50,
      completed: true,
      createdAt: addDaysISO(today, -2),
    },
  ];

  const logs: StudyLogEntry[] = [
    { date: addDaysISO(today, -6), minutes: 150, subjectId: 'sub_dsa' },
    { date: addDaysISO(today, -5), minutes: 180, subjectId: 'sub_linalg' },
    { date: addDaysISO(today, -4), minutes: 120, subjectId: 'sub_physics' },
    { date: addDaysISO(today, -3), minutes: 210, subjectId: 'sub_dsa' },
    { date: addDaysISO(today, -2), minutes: 195, subjectId: 'sub_econ' },
    { date: addDaysISO(today, -1), minutes: 240, subjectId: 'sub_dsa' },
    { date: today, minutes: 95, subjectId: 'sub_linalg' },
  ];

  const preferences = { ...DEFAULT_PREFERENCES };
  const timetable = generateTimetable(subjects, tasks, preferences);

  return {
    studentName: 'Maya Patel',
    termLabel: 'Winter Finals',
    subjects,
    tasks,
    timetable,
    preferences,
    logs,
  };
}
