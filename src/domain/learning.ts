// Motor de aprendizagem do NURI: regras puras, sem React nem navegador.
import {
  hangulById,
  hangulItems,
  phraseById,
  phrases,
  type HangulItem,
  type Lesson,
  type Phrase,
} from '../content/catalog'

export type Exercise =
  | {
      kind: 'choice'
      id: string
      itemId: string
      prompt: string
      promptKo?: string
      promptRoman?: string
      options: string[]
      answer: string
      explanation: string
    }
  | {
      kind: 'listening'
      id: string
      itemId: string
      audioText: string
      options: string[]
      answer: string
      explanation: string
    }
  | {
      kind: 'build_sentence'
      id: string
      itemId: string
      promptPt: string
      tokens: string[]
      answerTokens: string[]
      answerKo: string
      explanation: string
    }
  | {
      kind: 'typing'
      id: string
      itemId: string
      promptPt: string
      answerKo: string
      roman: string
      explanation: string
    }
  | {
      kind: 'hangul'
      id: string
      itemId: string
      char: string
      options: string[]
      answer: string
      explanation: string
    }

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy'

export interface SrsState {
  dueAt: string
  intervalDays: number
  reps: number
  lapses: number
  lastGrade: ReviewGrade | null
}

export interface ItemStat {
  seen: number
  attempts: number
  correct: number
  mastery: number // 0..100
  lastSeenAt: string | null
}

// ---------- Datas ----------
export function todayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d + days)
  return todayKey(date)
}

export function lastNDayKeys(n: number, from = new Date()): string[] {
  const keys: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() - i)
    keys.push(todayKey(date))
  }
  return keys
}

/** Sequência de dias ativos terminando hoje ou ontem. */
export function currentStreak(activeDays: string[], today = todayKey()): number {
  const set = new Set(activeDays)
  let cursor = set.has(today) ? today : addDaysKey(today, -1)
  if (!set.has(cursor)) return 0
  let streak = 0
  while (set.has(cursor)) {
    streak += 1
    cursor = addDaysKey(cursor, -1)
  }
  return streak
}

// ---------- XP e nível ----------
export const XP = {
  firstTryCorrect: 5,
  corrected: 3,
  review: 2,
  firstLesson: 15,
  dailyMission: 10,
} as const

export function xpForAnswer(correct: boolean, firstTry: boolean): number {
  if (!correct) return 0
  return firstTry ? XP.firstTryCorrect : XP.corrected
}

/** Nível linear de 100 XP (decisão de coordenação para o MVP). */
export function levelFromXp(xp: number): { level: number; intoLevel: number; needed: number; progress: number } {
  const level = Math.floor(xp / 100) + 1
  const intoLevel = xp % 100
  return { level, intoLevel, needed: 100, progress: intoLevel / 100 }
}

// ---------- Revisão espaçada ----------
const GOOD_STEPS = [1, 3, 7, 14, 30, 60]
const EASY_STEPS = [3, 7, 14, 30, 60, 60]

export function nextSrs(previous: SrsState | undefined, grade: ReviewGrade, now = new Date()): SrsState {
  const reps = previous?.reps ?? 0
  const lapses = previous?.lapses ?? 0
  let intervalDays: number
  let due: Date
  if (grade === 'again') {
    intervalDays = 0
    due = new Date(now.getTime() + 10 * 60 * 1000)
  } else if (grade === 'hard') {
    intervalDays = 1
    due = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  } else {
    const steps = grade === 'good' ? GOOD_STEPS : EASY_STEPS
    intervalDays = steps[Math.min(reps, steps.length - 1)]
    due = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000)
  }
  return {
    dueAt: due.toISOString(),
    intervalDays,
    reps: grade === 'again' ? 0 : reps + 1,
    lapses: grade === 'again' ? lapses + 1 : lapses,
    lastGrade: grade,
  }
}

export function isDue(srs: SrsState | undefined, now = new Date()): boolean {
  if (!srs) return false
  return new Date(srs.dueAt).getTime() <= now.getTime()
}

/** Domínio 0..100 a partir de acertos e repetições espaçadas. */
export function masteryFrom(stat: ItemStat | undefined, srs: SrsState | undefined): number {
  if (!stat || stat.attempts === 0) return 0
  const accuracy = stat.correct / stat.attempts
  const repsBonus = Math.min((srs?.reps ?? 0) * 12, 48)
  const seenBonus = Math.min(stat.seen * 4, 20)
  return Math.max(0, Math.min(100, Math.round(accuracy * 40 + repsBonus + seenBonus - (srs?.lapses ?? 0) * 5)))
}

export function masteryLabel(mastery: number, seen: boolean): 'novo' | 'aprendendo' | 'dominado' {
  if (!seen || mastery === 0) return 'novo'
  return mastery >= 70 ? 'dominado' : 'aprendendo'
}

// ---------- Normalização e validação de resposta ----------
export function normalizeKorean(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[.!?。！？,，]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

export function typingMatches(input: string, answerKo: string): boolean {
  return normalizeKorean(input) === normalizeKorean(answerKo)
}

// ---------- Geração determinística de exercícios ----------
function hashSeed(text: string): number {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function seededShuffle<T>(items: T[], seedText: string): T[] {
  const result = [...items]
  let seed = hashSeed(seedText) || 1
  const random = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507)
    seed ^= seed >>> 13
    return (seed >>> 0) / 4294967296
  }
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function distractors<T>(pool: T[], correct: T, count: number, seed: string, key: (item: T) => string): T[] {
  const others = pool.filter((item) => key(item) !== key(correct))
  return seededShuffle(others, seed).slice(0, count)
}

function phraseTokens(phrase: Phrase): string[] {
  return phrase.ko.replace(/[.!?]/g, '').split(/\s+/).filter(Boolean)
}

export function exercisesForPhrases(phraseIds: string[], seedPrefix: string): Exercise[] {
  const selected = phraseIds
    .map((id) => phraseById.get(id))
    .filter((phrase): phrase is Phrase => Boolean(phrase))
  if (selected.length === 0) return []

  const exercises: Exercise[] = []
  const [p0, p1, p2, p3] = [selected[0], selected[1] ?? selected[0], selected[2] ?? selected[0], selected[3] ?? selected[0]]

  // 1. Reconhecer: coreano -> português
  exercises.push({
    kind: 'choice',
    id: `${seedPrefix}-choice-${p0.id}`,
    itemId: p0.id,
    prompt: 'O que significa?',
    promptKo: p0.ko,
    promptRoman: p0.roman,
    options: seededShuffle(
      [p0.pt, ...distractors(phrases, p0, 3, `${seedPrefix}-d1`, (p) => p.id).map((p) => p.pt)],
      `${seedPrefix}-o1`,
    ),
    answer: p0.pt,
    explanation: p0.context,
  })

  // 2. Escuta
  exercises.push({
    kind: 'listening',
    id: `${seedPrefix}-listen-${p1.id}`,
    itemId: p1.id,
    audioText: p1.ko,
    options: seededShuffle(
      [p1.pt, ...distractors(phrases, p1, 3, `${seedPrefix}-d2`, (p) => p.id).map((p) => p.pt)],
      `${seedPrefix}-o2`,
    ),
    answer: p1.pt,
    explanation: `${p1.ko} (${p1.roman}) — ${p1.context}`,
  })

  // 3. Montar frase (frase com pelo menos 2 blocos; senão, escolha reversa)
  const buildCandidate = selected.find((phrase) => phraseTokens(phrase).length >= 2) ?? p2
  const tokens = phraseTokens(buildCandidate)
  if (tokens.length >= 2) {
    exercises.push({
      kind: 'build_sentence',
      id: `${seedPrefix}-build-${buildCandidate.id}`,
      itemId: buildCandidate.id,
      promptPt: buildCandidate.pt,
      tokens: seededShuffle(tokens, `${seedPrefix}-tokens`),
      answerTokens: tokens,
      answerKo: buildCandidate.ko,
      explanation: buildCandidate.context,
    })
  } else {
    exercises.push(reverseChoice(buildCandidate, seedPrefix))
  }

  // 4. Digitação
  exercises.push({
    kind: 'typing',
    id: `${seedPrefix}-typing-${p3.id}`,
    itemId: p3.id,
    promptPt: p3.pt,
    answerKo: p3.ko,
    roman: p3.roman,
    explanation: p3.context,
  })

  // 5. Escolha reversa: português -> coreano
  exercises.push(reverseChoice(p2, seedPrefix))

  return exercises
}

function reverseChoice(phrase: Phrase, seedPrefix: string): Exercise {
  return {
    kind: 'choice',
    id: `${seedPrefix}-reverse-${phrase.id}`,
    itemId: phrase.id,
    prompt: `Como se diz “${phrase.pt}” em coreano?`,
    options: seededShuffle(
      [phrase.ko, ...distractors(phrases, phrase, 3, `${seedPrefix}-d5`, (p) => p.id).map((p) => p.ko)],
      `${seedPrefix}-o5`,
    ),
    answer: phrase.ko,
    explanation: `${phrase.roman} — ${phrase.context}`,
  }
}

export function exercisesForLesson(lesson: Lesson): Exercise[] {
  return exercisesForPhrases(lesson.phraseIds, lesson.id)
}

export function exercisesForHangul(items: HangulItem[], seedPrefix: string): Exercise[] {
  return items.slice(0, 6).map((item, index) => ({
    kind: 'hangul' as const,
    id: `${seedPrefix}-hangul-${item.id}-${index}`,
    itemId: item.id,
    char: item.char,
    options: seededShuffle(
      [item.sound, ...distractors(hangulItems, item, 3, `${seedPrefix}-hd-${item.id}`, (h) => h.id).map((h) => h.sound)],
      `${seedPrefix}-ho-${item.id}`,
    ),
    answer: item.sound,
    explanation: `${item.char} (${item.name}) aparece em ${item.exampleKo} (${item.exampleRoman}), ${item.examplePt}. ${item.tip}`,
  }))
}

export function itemLabel(itemId: string): { ko: string; roman: string; pt: string; context: string } | null {
  const phrase = phraseById.get(itemId)
  if (phrase) return { ko: phrase.ko, roman: phrase.roman, pt: phrase.pt, context: phrase.context }
  const hangul = hangulById.get(itemId)
  if (hangul) {
    return {
      ko: hangul.char,
      roman: hangul.sound,
      pt: `${hangul.exampleKo} (${hangul.exampleRoman}) — ${hangul.examplePt}`,
      context: hangul.tip,
    }
  }
  return null
}

// ---------- Backup ----------
export const STORAGE_KEY = 'app-coreano'
export const SCHEMA_VERSION = 1

export interface BackupEnvelope<T> {
  schemaVersion: number
  exportedAt: string
  data: T
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Valida o envelope de backup sem tocar nos dados atuais. */
export function validateBackup(raw: unknown): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  if (!isRecord(raw)) return { ok: false, error: 'O arquivo não é um backup válido do NURI.' }
  if (raw.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, error: `Versão de backup não suportada: ${String(raw.schemaVersion)}.` }
  }
  if (!isRecord(raw.data)) return { ok: false, error: 'Backup sem dados.' }
  const { settings, progress } = raw.data as Record<string, unknown>
  if (!isRecord(settings) || !isRecord(progress)) {
    return { ok: false, error: 'Backup incompleto: faltam configurações ou progresso.' }
  }
  if (typeof progress.xp !== 'number' || !Array.isArray(progress.activeDays) || !isRecord(progress.itemStats)) {
    return { ok: false, error: 'Progresso do backup está corrompido.' }
  }
  return { ok: true, data: raw.data as Record<string, unknown> }
}
