import { describe, expect, it } from 'vitest'
import { hangulItems, lessons, phrases, units } from '../content/catalog'
import {
  currentStreak,
  exercisesForHangul,
  exercisesForLesson,
  levelFromXp,
  nextSrs,
  normalizeKorean,
  typingMatches,
  validateBackup,
  xpForAnswer,
} from './learning'

describe('catálogo', () => {
  it('tem 7 unidades, 21 lições, 56 frases e 40 itens de Hangul', () => {
    expect(units).toHaveLength(7)
    expect(lessons).toHaveLength(21)
    expect(phrases).toHaveLength(56)
    expect(hangulItems).toHaveLength(40)
  })

  it('gera 5 exercícios por lição com tipos variados e resposta presente nas opções', () => {
    for (const lesson of lessons) {
      const exercises = exercisesForLesson(lesson)
      expect(exercises).toHaveLength(5)
      const kinds = new Set(exercises.map((exercise) => exercise.kind))
      expect(kinds.has('choice')).toBe(true)
      expect(kinds.has('listening')).toBe(true)
      expect(kinds.has('typing')).toBe(true)
      for (const exercise of exercises) {
        if (exercise.kind === 'choice' || exercise.kind === 'listening' || exercise.kind === 'hangul') {
          expect(exercise.options).toContain(exercise.answer)
          expect(new Set(exercise.options).size).toBe(exercise.options.length)
        }
        if (exercise.kind === 'build_sentence') {
          expect([...exercise.tokens].sort()).toEqual([...exercise.answerTokens].sort())
        }
      }
    }
  })

  it('gera exercícios de Hangul com som correto entre as opções', () => {
    const exercises = exercisesForHangul(hangulItems.slice(0, 6), 'teste')
    expect(exercises).toHaveLength(6)
    for (const exercise of exercises) {
      if (exercise.kind === 'hangul') expect(exercise.options).toContain(exercise.answer)
    }
  })
})

describe('XP e nível', () => {
  it('premia acerto de primeira, correção e não pune erro', () => {
    expect(xpForAnswer(true, true)).toBe(5)
    expect(xpForAnswer(true, false)).toBe(3)
    expect(xpForAnswer(false, true)).toBe(0)
  })

  it('nível sobe a cada 100 XP', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(99).level).toBe(1)
    expect(levelFromXp(100).level).toBe(2)
    expect(levelFromXp(250)).toMatchObject({ level: 3, intoLevel: 50 })
  })
})

describe('sequência de dias', () => {
  it('conta dias consecutivos terminando hoje', () => {
    expect(currentStreak(['2026-12-18', '2026-12-19', '2026-12-20'], '2026-12-20')).toBe(3)
  })

  it('mantém a sequência se hoje ainda não estudou, mas ontem sim', () => {
    expect(currentStreak(['2026-12-19', '2026-12-20'], '2026-12-21')).toBe(2)
  })

  it('zera após um dia perdido e atravessa virada de mês/ano', () => {
    expect(currentStreak(['2026-12-18'], '2026-12-20')).toBe(0)
    expect(currentStreak(['2026-12-31', '2027-01-01'], '2027-01-01')).toBe(2)
  })
})

describe('revisão espaçada', () => {
  const now = new Date('2026-12-20T12:00:00')

  it('errei volta em 10 minutos e zera repetições', () => {
    const srs = nextSrs({ dueAt: now.toISOString(), intervalDays: 7, reps: 3, lapses: 0, lastGrade: 'good' }, 'again', now)
    expect(new Date(srs.dueAt).getTime() - now.getTime()).toBe(10 * 60 * 1000)
    expect(srs.reps).toBe(0)
    expect(srs.lapses).toBe(1)
  })

  it('difícil volta em 1 dia; bom e fácil espaçam progressivamente', () => {
    expect(nextSrs(undefined, 'hard', now).intervalDays).toBe(1)
    expect(nextSrs(undefined, 'good', now).intervalDays).toBe(1)
    const good3 = nextSrs({ dueAt: now.toISOString(), intervalDays: 3, reps: 2, lapses: 0, lastGrade: 'good' }, 'good', now)
    expect(good3.intervalDays).toBe(7)
    expect(nextSrs(undefined, 'easy', now).intervalDays).toBe(3)
  })
})

describe('normalização de coreano', () => {
  it('ignora pontuação e espaços na digitação', () => {
    expect(typingMatches('안녕하세요', '안녕하세요.')).toBe(true)
    expect(typingMatches('물 주세요!', '물 주세요.')).toBe(true)
    expect(typingMatches('감사합니다', '안녕하세요.')).toBe(false)
  })

  it('normaliza Unicode para NFC', () => {
    const decomposed = '한글'.normalize('NFD')
    expect(normalizeKorean(decomposed)).toBe('한글')
  })
})

describe('backup', () => {
  const valid = {
    schemaVersion: 1,
    exportedAt: '2026-12-20T12:00:00.000Z',
    data: {
      settings: { theme: 'light', showRoman: true, audioRate: 0.9, sound: true },
      progress: { xp: 42, activeDays: ['2026-12-20'], itemStats: {} },
    },
  }

  it('aceita backup válido', () => {
    expect(validateBackup(valid).ok).toBe(true)
  })

  it('rejeita versão incompatível, lixo e progresso corrompido', () => {
    expect(validateBackup({ ...valid, schemaVersion: 99 }).ok).toBe(false)
    expect(validateBackup('não é backup').ok).toBe(false)
    expect(validateBackup(null).ok).toBe(false)
    expect(
      validateBackup({ schemaVersion: 1, data: { settings: {}, progress: { xp: 'muito' } } }).ok,
    ).toBe(false)
  })
})
