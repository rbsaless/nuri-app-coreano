import { create } from 'zustand'
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  XP,
  isRecord,
  masteryFrom,
  nextSrs,
  todayKey,
  validateBackup,
  xpForAnswer,
  type ItemStat,
  type ReviewGrade,
  type SrsState,
} from '../domain/learning'

export interface Settings {
  theme: 'light' | 'dark' | 'system'
  showRoman: boolean
  audioRate: number
  sound: boolean
}

export interface DayRecord {
  xp: number
  answers: number
  correct: number
}

export interface Progress {
  xp: number
  xpEvents: string[]
  activeDays: string[]
  completedLessons: Record<string, string> // lessonId -> data da primeira conclusão
  itemStats: Record<string, ItemStat>
  srs: Record<string, SrsState>
  favorites: string[]
  history: Record<string, DayRecord>
}

const defaultSettings: Settings = { theme: 'light', showRoman: true, audioRate: 0.9, sound: true }

const emptyProgress = (): Progress => ({
  xp: 0,
  xpEvents: [],
  activeDays: [],
  completedLessons: {},
  itemStats: {},
  srs: {},
  favorites: [],
  history: {},
})

function sanitizeProgress(raw: unknown): Progress {
  const base = emptyProgress()
  if (!isRecord(raw)) return base
  return {
    xp: typeof raw.xp === 'number' && raw.xp >= 0 ? raw.xp : 0,
    xpEvents: Array.isArray(raw.xpEvents) ? raw.xpEvents.filter((v): v is string => typeof v === 'string') : [],
    activeDays: Array.isArray(raw.activeDays) ? raw.activeDays.filter((v): v is string => typeof v === 'string') : [],
    completedLessons: isRecord(raw.completedLessons) ? (raw.completedLessons as Record<string, string>) : {},
    itemStats: isRecord(raw.itemStats) ? (raw.itemStats as Record<string, ItemStat>) : {},
    srs: isRecord(raw.srs) ? (raw.srs as Record<string, SrsState>) : {},
    favorites: Array.isArray(raw.favorites) ? raw.favorites.filter((v): v is string => typeof v === 'string') : [],
    history: isRecord(raw.history) ? (raw.history as Record<string, DayRecord>) : {},
  }
}

function sanitizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return defaultSettings
  return {
    theme: raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : 'light',
    showRoman: raw.showRoman !== false,
    audioRate: typeof raw.audioRate === 'number' ? Math.min(1.2, Math.max(0.5, raw.audioRate)) : 0.9,
    sound: raw.sound !== false,
  }
}

function loadInitial(): { settings: Settings; progress: Progress } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { settings: defaultSettings, progress: emptyProgress() }
    const parsed: unknown = JSON.parse(raw)
    const result = validateBackup(parsed)
    if (!result.ok) return { settings: defaultSettings, progress: emptyProgress() }
    return {
      settings: sanitizeSettings(result.data.settings),
      progress: sanitizeProgress(result.data.progress),
    }
  } catch {
    return { settings: defaultSettings, progress: emptyProgress() }
  }
}

function persist(settings: Settings, progress: Progress): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: { settings, progress } }),
    )
  } catch {
    // Armazenamento cheio/indisponível: o app continua em memória.
  }
}

interface AppState {
  settings: Settings
  progress: Progress
  updateSettings: (patch: Partial<Settings>) => void
  /** Registra resposta de exercício. Retorna XP ganho (0 se duplicado). */
  answerExercise: (itemId: string, exerciseId: string, correct: boolean, firstTry: boolean) => number
  /** Conclui lição/missão. Retorna XP de bônus ganho. */
  completeSession: (options: { lessonId?: string; dailyMission?: boolean }) => number
  gradeReview: (itemId: string, grade: ReviewGrade) => number
  toggleFavorite: (phraseId: string) => void
  exportBackup: () => string
  importBackup: (raw: unknown) => { ok: boolean; error?: string }
  resetAll: () => void
}

function grantXp(progress: Progress, eventId: string, amount: number): { progress: Progress; gained: number } {
  if (amount <= 0 || progress.xpEvents.includes(eventId)) return { progress, gained: 0 }
  const today = todayKey()
  const day = progress.history[today] ?? { xp: 0, answers: 0, correct: 0 }
  return {
    gained: amount,
    progress: {
      ...progress,
      xp: progress.xp + amount,
      xpEvents: [...progress.xpEvents, eventId],
      activeDays: progress.activeDays.includes(today) ? progress.activeDays : [...progress.activeDays, today],
      history: { ...progress.history, [today]: { ...day, xp: day.xp + amount } },
    },
  }
}

const initial = loadInitial()

export const useAppStore = create<AppState>()((set, get) => ({
  settings: initial.settings,
  progress: initial.progress,

  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch }
    set({ settings })
    persist(settings, get().progress)
  },

  answerExercise: (itemId, exerciseId, correct, firstTry) => {
    const today = todayKey()
    let progress = get().progress
    const previous = progress.itemStats[itemId] ?? { seen: 0, attempts: 0, correct: 0, mastery: 0, lastSeenAt: null }
    const stat: ItemStat = {
      seen: previous.seen + (firstTry ? 1 : 0),
      attempts: previous.attempts + 1,
      correct: previous.correct + (correct ? 1 : 0),
      mastery: previous.mastery,
      lastSeenAt: new Date().toISOString(),
    }
    // Agenda revisão para itens respondidos em missão, sem encurtar um prazo maior já existente.
    const existingSrs = progress.srs[itemId]
    const srs = existingSrs ?? nextSrs(undefined, correct ? 'good' : 'again')
    stat.mastery = masteryFrom(stat, srs)
    const day = progress.history[today] ?? { xp: 0, answers: 0, correct: 0 }
    progress = {
      ...progress,
      itemStats: { ...progress.itemStats, [itemId]: stat },
      srs: { ...progress.srs, [itemId]: srs },
      activeDays: progress.activeDays.includes(today) ? progress.activeDays : [...progress.activeDays, today],
      history: {
        ...progress.history,
        [today]: { ...day, answers: day.answers + 1, correct: day.correct + (correct ? 1 : 0) },
      },
    }
    // Anti-duplicidade: XP de exercício uma vez por item/tipo/dia.
    const granted = grantXp(progress, `ex:${today}:${exerciseId}`, xpForAnswer(correct, firstTry))
    set({ progress: granted.progress })
    persist(get().settings, granted.progress)
    return granted.gained
  },

  completeSession: ({ lessonId, dailyMission }) => {
    const today = todayKey()
    let progress = get().progress
    let gained = 0
    if (lessonId && !progress.completedLessons[lessonId]) {
      progress = { ...progress, completedLessons: { ...progress.completedLessons, [lessonId]: today } }
      const granted = grantXp(progress, `lesson:${lessonId}`, XP.firstLesson)
      progress = granted.progress
      gained += granted.gained
    }
    if (dailyMission) {
      const granted = grantXp(progress, `daily:${today}`, XP.dailyMission)
      progress = granted.progress
      gained += granted.gained
    }
    if (!progress.activeDays.includes(today)) {
      progress = { ...progress, activeDays: [...progress.activeDays, today] }
    }
    set({ progress })
    persist(get().settings, progress)
    return gained
  },

  gradeReview: (itemId, grade) => {
    const today = todayKey()
    let progress = get().progress
    const srs = nextSrs(progress.srs[itemId], grade)
    const previous = progress.itemStats[itemId] ?? { seen: 0, attempts: 0, correct: 0, mastery: 0, lastSeenAt: null }
    const stat: ItemStat = {
      seen: previous.seen + 1,
      attempts: previous.attempts + 1,
      correct: previous.correct + (grade === 'again' ? 0 : 1),
      mastery: 0,
      lastSeenAt: new Date().toISOString(),
    }
    stat.mastery = masteryFrom(stat, srs)
    const day = progress.history[today] ?? { xp: 0, answers: 0, correct: 0 }
    progress = {
      ...progress,
      srs: { ...progress.srs, [itemId]: srs },
      itemStats: { ...progress.itemStats, [itemId]: stat },
      activeDays: progress.activeDays.includes(today) ? progress.activeDays : [...progress.activeDays, today],
      history: {
        ...progress.history,
        [today]: { ...day, answers: day.answers + 1, correct: day.correct + (grade === 'again' ? 0 : 1) },
      },
    }
    const granted = grantXp(progress, `review:${today}:${itemId}`, XP.review)
    set({ progress: granted.progress })
    persist(get().settings, granted.progress)
    return granted.gained
  },

  toggleFavorite: (phraseId) => {
    const progress = get().progress
    const favorites = progress.favorites.includes(phraseId)
      ? progress.favorites.filter((id) => id !== phraseId)
      : [...progress.favorites, phraseId]
    const next = { ...progress, favorites }
    set({ progress: next })
    persist(get().settings, next)
  },

  exportBackup: () =>
    JSON.stringify(
      {
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        data: { settings: get().settings, progress: get().progress },
      },
      null,
      2,
    ),

  importBackup: (raw) => {
    const result = validateBackup(raw)
    if (!result.ok) return { ok: false, error: result.error }
    const settings = sanitizeSettings(result.data.settings)
    const progress = sanitizeProgress(result.data.progress)
    set({ settings, progress })
    persist(settings, progress)
    return { ok: true }
  },

  resetAll: () => {
    const progress = emptyProgress()
    set({ progress })
    persist(get().settings, progress)
  },
}))
