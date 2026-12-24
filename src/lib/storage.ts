import { StudyAppData } from '@/src/types/study';
import { createSeedData, DEFAULT_PREFERENCES } from '@/src/lib/planner';

const STORAGE_KEY = 'cadence-study-planner-v1';
const THEME_KEY = 'cadence-theme';

export function loadStudyData(): StudyAppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedData();
    }
    const parsed = JSON.parse(raw) as Partial<StudyAppData>;
    if (!parsed || !Array.isArray(parsed.subjects) || !Array.isArray(parsed.tasks)) {
      return createSeedData();
    }
    return {
      studentName: typeof parsed.studentName === 'string' && parsed.studentName.trim() ? parsed.studentName : 'Student',
      termLabel: typeof parsed.termLabel === 'string' ? parsed.termLabel : 'Current Term',
      subjects: parsed.subjects,
      tasks: parsed.tasks,
      timetable: Array.isArray(parsed.timetable) ? parsed.timetable : [],
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences || {}),
      },
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch {
    return createSeedData();
  }
}

export function saveStudyData(data: StudyAppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // fallback
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
