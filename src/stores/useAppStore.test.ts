import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEY } from '../domain/learning'
import { useAppStore } from './useAppStore'

describe('store do NURI', () => {
  beforeEach(() => {
    localStorage.clear()
    useAppStore.getState().resetAll()
  })

  it('XP de exercício não duplica no mesmo dia', () => {
    const store = useAppStore.getState()
    const first = store.answerExercise('cumprimentos-1', 'ex-teste', true, true)
    const second = useAppStore.getState().answerExercise('cumprimentos-1', 'ex-teste', true, true)
    expect(first).toBe(5)
    expect(second).toBe(0)
    expect(useAppStore.getState().progress.xp).toBe(5)
  })

  it('bônus de lição e missão diária só entram uma vez', () => {
    const store = useAppStore.getState()
    expect(store.completeSession({ lessonId: 'cumprimentos-l1', dailyMission: true })).toBe(25)
    expect(useAppStore.getState().completeSession({ lessonId: 'cumprimentos-l1', dailyMission: true })).toBe(0)
    expect(useAppStore.getState().progress.xp).toBe(25)
  })

  it('persiste no LocalStorage na chave app-coreano com schemaVersion', () => {
    useAppStore.getState().answerExercise('cumprimentos-1', 'ex-persist', true, true)
    const raw = localStorage.getItem(STORAGE_KEY)
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw as string) as { schemaVersion: number; data: { progress: { xp: number } } }
    expect(parsed.schemaVersion).toBe(1)
    expect(parsed.data.progress.xp).toBe(5)
  })

  it('importação inválida não altera o progresso atual', () => {
    useAppStore.getState().answerExercise('cumprimentos-1', 'ex-keep', true, true)
    const result = useAppStore.getState().importBackup({ schemaVersion: 99, data: {} })
    expect(result.ok).toBe(false)
    expect(useAppStore.getState().progress.xp).toBe(5)
  })

  it('exportar e importar restaura o progresso', () => {
    useAppStore.getState().toggleFavorite('cumprimentos-1')
    useAppStore.getState().answerExercise('cumprimentos-2', 'ex-roundtrip', true, true)
    const backup = JSON.parse(useAppStore.getState().exportBackup()) as unknown
    useAppStore.getState().resetAll()
    expect(useAppStore.getState().progress.xp).toBe(0)
    expect(useAppStore.getState().importBackup(backup).ok).toBe(true)
    expect(useAppStore.getState().progress.xp).toBe(5)
    expect(useAppStore.getState().progress.favorites).toContain('cumprimentos-1')
  })

  it('revisão agenda o item e concede XP uma vez por dia', () => {
    const store = useAppStore.getState()
    expect(store.gradeReview('cumprimentos-1', 'good')).toBe(2)
    expect(useAppStore.getState().gradeReview('cumprimentos-1', 'good')).toBe(0)
    expect(useAppStore.getState().progress.srs['cumprimentos-1'].intervalDays).toBeGreaterThan(0)
  })
})
