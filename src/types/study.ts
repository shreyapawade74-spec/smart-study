export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type Priority = 'Low' | 'Medium' | 'High';
export type ActiveView = 'overview' | 'subjects' | 'timetable' | 'checklist' | 'progress';
export type SubjectColorKey = 'violet' | 'indigo' | 'blue' | 'sky' | 'fuchsia' | 'teal';

export interface SubjectColorStyle {
  key: SubjectColorKey;
  label: string;
  hex: string;
  barClass: string;
  textClass: string;
  softBgClass: string;
  borderClass: string;
  dotClass: string;
}

export const SUBJECT_COLORS: Record<SubjectColorKey, SubjectColorStyle> = {
  violet: {
    key: 'violet',
    label: 'Violet',
    hex: '#7C3AED',
    barClass: 'bg-violet-600 dark:bg-violet-500',
    textClass: 'text-violet-700 dark:text-violet-300',
    softBgClass: 'bg-violet-50 dark:bg-violet-950/40',
    borderClass: 'border-violet-200 dark:border-violet-800/60',
    dotClass: 'bg-violet-500',
  },
  indigo: {
    key: 'indigo',
    label: 'Indigo',
    hex: '#4F46E5',
    barClass: 'bg-indigo-600 dark:bg-indigo-500',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    softBgClass: 'bg-indigo-50 dark:bg-indigo-950/40',
    borderClass: 'border-indigo-200 dark:border-indigo-800/60',
    dotClass: 'bg-indigo-500',
  },
  blue: {
    key: 'blue',
    label: 'Blue',
    hex: '#2563EB',
    barClass: 'bg-blue-600 dark:bg-blue-500',
    textClass: 'text-blue-700 dark:text-blue-300',
    softBgClass: 'bg-blue-50 dark:bg-blue-950/40',
    borderClass: 'border-blue-200 dark:border-blue-800/60',
    dotClass: 'bg-blue-500',
  },
  sky: {
    key: 'sky',
    label: 'Sky',
    hex: '#0284C7',
    barClass: 'bg-sky-600 dark:bg-sky-500',
    textClass: 'text-sky-700 dark:text-sky-300',
    softBgClass: 'bg-sky-50 dark:bg-sky-950/40',
    borderClass: 'border-sky-200 dark:border-sky-800/60',
    dotClass: 'bg-sky-500',
  },
  fuchsia: {
    key: 'fuchsia',
    label: 'Orchid',
    hex: '#A21CAF',
    barClass: 'bg-fuchsia-600 dark:bg-fuchsia-500',
    textClass: 'text-fuchsia-700 dark:text-fuchsia-300',
    softBgClass: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
    borderClass: 'border-fuchsia-200 dark:border-fuchsia-800/60',
    dotClass: 'bg-fuchsia-500',
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    hex: '#0D9488',
    barClass: 'bg-teal-600 dark:bg-teal-500',
    textClass: 'text-teal-700 dark:text-teal-300',
    softBgClass: 'bg-teal-50 dark:bg-teal-950/40',
    borderClass: 'border-teal-200 dark:border-teal-800/60',
    dotClass: 'bg-teal-500',
  },
};

export const SUBJECT_COLOR_LIST: SubjectColorStyle[] = Object.values(SUBJECT_COLORS);

export interface Subject {
  id: string;
  name: string;
  code: string;
  examDate: string; // YYYY-MM-DD
  difficulty: Difficulty;
  priority: Priority;
  targetHours: number;
  completedHours: number;
  color: SubjectColorKey;
  notes?: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string | null;
  dueDate: string; // YYYY-MM-DD or ''
  priority: Priority;
  estimatedMinutes: number;
  completed: boolean;
  createdAt: string;
}

export interface TimetableSession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  durationMinutes: number;
  type: 'study' | 'break';
  subjectId: string | null;
  title: string;
  focusLabel: string;
  completed: boolean;
  isCustom?: boolean;
}

export interface TimetablePreferences {
  dailyHours: number; // 1 to 12
  startTime: string; // HH:MM
  sessionLength: number; // 30 | 45 | 60 | 90
  breakLength: number; // 5 | 10 | 15 | 20
  horizonDays: number; // 1 | 3 | 7
}

export interface StudyLogEntry {
  date: string; // YYYY-MM-DD
  minutes: number;
  subjectId?: string;
}

export interface StudyAppData {
  studentName: string;
  termLabel: string;
  subjects: Subject[];
  tasks: StudyTask[];
  timetable: TimetableSession[];
  preferences: TimetablePreferences;
  logs: StudyLogEntry[];
}
