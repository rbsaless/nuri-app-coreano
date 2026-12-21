import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3, Check, ChevronRight, Download, Flame, Headphones, Home, Map,
  MessageCircle, Play, RefreshCw, RotateCcw, Search, Settings, Sparkles,
  Star, Trash2, Trophy, Type, Upload, Volume2, X, Zap,
} from 'lucide-react'
import { hangulItems, lessons, phraseById, phrases, units, type HangulItem } from './content/catalog'
import {
  currentStreak, exercisesForHangul, exercisesForLesson, exercisesForPhrases, isDue,
  itemLabel, lastNDayKeys, levelFromXp, masteryLabel, seededShuffle, todayKey,
  typingMatches, type Exercise, type ReviewGrade,
} from './domain/learning'
import { feedbackTone, koreanVoiceAvailable, speakKorean } from './services/audio'
import { useAppStore } from './stores/useAppStore'

const WeekChart = lazy(() => import('./components/WeekChart'))

type View = 'hoje' | 'hangul' | 'trilhas' | 'revisao' | 'progresso' | 'frases' | 'config'

interface MissionConfig {
  title: string
  subtitle: string
  exercises: Exercise[]
  lessonId?: string
  dailyMission?: boolean
}

const NAV: Array<{ view: View; label: string; icon: typeof Home }> = [
  { view: 'hoje', label: 'Hoje', icon: Home },
  { view: 'hangul', label: 'Hangul Lab', icon: Type },
  { view: 'trilhas', label: 'Trilhas', icon: Map },
  { view: 'revisao', label: 'Revisão', icon: RefreshCw },
  { view: 'progresso', label: 'Progresso', icon: BarChart3 },
]

function greeting(): string {
  const hour = new Date().getHours()
  return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
}

function AudioButton({ text, label }: { text: string; label?: string }) {
  const audioRate = useAppStore((state) => state.settings.audioRate)
  const [unavailable, setUnavailable] = useState(false)
  return (
    <span className="audio-wrap">
      <button type="button" className="icon-btn audio-btn" aria-label={label ?? `Ouvir ${text} em coreano`}
        onClick={() => setUnavailable(!speakKorean(text, audioRate))}>
        <Volume2 size={20} aria-hidden />
      </button>
      {unavailable && <span className="audio-fallback">Áudio coreano indisponível neste navegador.</span>}
    </span>
  )
}

function KoreanText({ ko, roman, large }: { ko: string; roman?: string; large?: boolean }) {
  const showRoman = useAppStore((state) => state.settings.showRoman)
  return (
    <span className={large ? 'ko-block ko-large' : 'ko-block'}>
      <span lang="ko" className="ko-text">{ko}</span>
      {showRoman && roman && <span className="roman">{roman}</span>}
    </span>
  )
}

export default function App() {
  const settings = useAppStore((state) => state.settings)
  const progress = useAppStore((state) => state.progress)
  const [view, setView] = useState<View>('hoje')
  const [mission, setMission] = useState<MissionConfig | null>(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    const apply = () => {
      const dark = settings.theme === 'dark' ||
        (settings.theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    media?.addEventListener?.('change', apply)
    return () => media?.removeEventListener?.('change', apply)
  }, [settings.theme])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const streak = currentStreak(progress.activeDays)
  const level = levelFromXp(progress.xp)
  const go = (next: View) => { setMission(null); setView(next); window.scrollTo({ top: 0 }) }

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Navegação principal">
        <button type="button" className="brand" onClick={() => go('hoje')} aria-label="NURI, ir para Hoje">
          <span className="brand-mark" lang="ko">누</span>
          <span><strong>NURI</strong><small lang="ko">누리 · coreano vivo</small></span>
        </button>
        <nav className="side-nav">
          {NAV.map(({ view: itemView, label, icon: Icon }) => (
            <button key={itemView} type="button"
              className={view === itemView && !mission ? 'nav-item active' : 'nav-item'}
              aria-current={view === itemView && !mission ? 'page' : undefined}
              onClick={() => go(itemView)}>
              <Icon size={20} aria-hidden /> {label}
            </button>
          ))}
          <button type="button" className={view === 'frases' && !mission ? 'nav-item active' : 'nav-item'} onClick={() => go('frases')}>
            <MessageCircle size={20} aria-hidden /> Frases Úteis
          </button>
          <button type="button" className={view === 'config' && !mission ? 'nav-item active' : 'nav-item'} onClick={() => go('config')}>
            <Settings size={20} aria-hidden /> Configurações
          </button>
        </nav>
        <div className="side-stats" aria-label="Seu progresso resumido">
          <span><Flame size={17} aria-hidden /> {streak} {streak === 1 ? 'dia' : 'dias'}</span>
          <span><Zap size={17} aria-hidden /> {progress.xp} XP</span>
          <span>Nível {level.level}</span>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button type="button" className="brand compact" onClick={() => go('hoje')} aria-label="NURI, ir para Hoje">
            <span className="brand-mark" lang="ko">누</span><strong>NURI</strong>
          </button>
          <div className="top-chips" aria-label="Sequência e XP">
            <span className="chip"><Flame size={16} aria-hidden /> {streak}</span>
            <span className="chip"><Zap size={16} aria-hidden /> {progress.xp} XP</span>
            <button type="button" className="icon-btn" aria-label="Abrir configurações" onClick={() => go('config')}>
              <Settings size={20} aria-hidden />
            </button>
          </div>
        </header>

        <main className="content">
          {mission ? (
            <MissionRunner mission={mission} onExit={() => setMission(null)} />
          ) : view === 'hoje' ? (
            <TodayView go={go} startMission={setMission} />
          ) : view === 'hangul' ? (
            <HangulView startMission={setMission} />
          ) : view === 'trilhas' ? (
            <TrailsView go={go} startMission={setMission} />
          ) : view === 'revisao' ? (
            <ReviewView go={go} />
          ) : view === 'progresso' ? (
            <ProgressView />
          ) : view === 'frases' ? (
            <PhrasesView startMission={setMission} />
          ) : (
            <SettingsView setToast={setToast} />
          )}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Navegação principal">
        {NAV.map(({ view: itemView, label, icon: Icon }) => (
          <button key={itemView} type="button"
            className={view === itemView && !mission ? 'bottom-item active' : 'bottom-item'}
            aria-current={view === itemView && !mission ? 'page' : undefined}
            onClick={() => go(itemView)}>
            <Icon size={21} aria-hidden /><span>{label.replace(' Lab', '')}</span>
          </button>
        ))}
      </nav>

      <div className="sr-only" aria-live="polite">{toast}</div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

function TodayView({ go, startMission }: { go: (view: View) => void; startMission: (mission: MissionConfig) => void }) {
  const progress = useAppStore((state) => state.progress)
  const today = todayKey()
  const day = progress.history[today] ?? { xp: 0, answers: 0, correct: 0 }
  const dueCount = Object.values(progress.srs).filter((srs) => isDue(srs)).length
  const nextLesson = lessons.find((lesson) => !progress.completedLessons[lesson.id]) ?? lessons[lessons.length - 1]
  const phraseOfDay = phrases[Number(today.replaceAll('-', '')) % phrases.length]
  const level = levelFromXp(progress.xp)
  const streak = currentStreak(progress.activeDays)

  return (
    <section aria-labelledby="today-title">
      <p className="eyebrow">{greeting()}, Rômulo</p>
      <h1 id="today-title" className="page-title">Coreano em <span lang="ko">5분</span>, sem enrolação.</h1>
      <p className="lead">Uma missão curta, frases que você usa de verdade e revisão na hora certa.</p>

      <article className="hero-card">
        <div className="hero-hangul" lang="ko" aria-hidden>오늘</div>
        <div>
          <p className="eyebrow light">Missão do dia · 3 a 7 min</p>
          <h2>{nextLesson.title}</h2>
          <p>{nextLesson.goal}. Cinco exercícios misturando escuta, montagem e digitação.</p>
          <button type="button" className="btn btn-lime btn-large"
            onClick={() => startMission({ title: 'Missão do dia', subtitle: nextLesson.title, exercises: exercisesForLesson(nextLesson), lessonId: nextLesson.id, dailyMission: true })}>
            <Play size={19} aria-hidden /> Começar agora
          </button>
        </div>
        <div className="hero-stats">
          <span><Flame size={18} aria-hidden /><strong>{streak}</strong><small>sequência</small></span>
          <span><Zap size={18} aria-hidden /><strong>{progress.xp}</strong><small>XP total</small></span>
          <span><Trophy size={18} aria-hidden /><strong>{level.level}</strong><small>nível</small></span>
        </div>
      </article>

      <div className="grid-2">
        <article className="card">
          <div className="card-head"><h2>Frase do dia</h2><AudioButton text={phraseOfDay.ko} /></div>
          <KoreanText ko={phraseOfDay.ko} roman={phraseOfDay.roman} large />
          <p className="translation">{phraseOfDay.pt}</p>
          <p className="muted">{phraseOfDay.context}</p>
          <button type="button" className="btn btn-ghost" onClick={() => go('frases')}>
            Ver frases úteis <ChevronRight size={17} aria-hidden />
          </button>
        </article>
        <article className="card">
          <h2>Hoje até agora</h2>
          <dl className="stat-list">
            <div><dt>XP de hoje</dt><dd>{day.xp}</dd></div>
            <div><dt>Respostas</dt><dd>{day.answers}</dd></div>
            <div><dt>Precisão</dt><dd>{day.answers ? `${Math.round((day.correct / day.answers) * 100)}%` : '—'}</dd></div>
            <div><dt>Revisões pendentes</dt><dd>{dueCount}</dd></div>
          </dl>
          <div className="progress-track" role="progressbar" aria-valuenow={level.intoLevel} aria-valuemin={0} aria-valuemax={level.needed}
            aria-label={`Progresso para o nível ${level.level + 1}`}>
            <span style={{ width: `${level.progress * 100}%` }} />
          </div>
          <p className="muted">{level.intoLevel} de {level.needed} XP para o nível {level.level + 1}</p>
        </article>
      </div>

      <h2 className="section-title">Continuar aprendendo</h2>
      <div className="shortcut-grid">
        <button type="button" className="shortcut" onClick={() => go('hangul')}>
          <span lang="ko">한글</span><strong>Hangul Lab</strong><small>Letras, sons e sílabas</small>
        </button>
        <button type="button" className="shortcut" onClick={() => go('trilhas')}>
          <span lang="ko">길</span><strong>Trilhas</strong><small>7 situações reais</small>
        </button>
        <button type="button" className="shortcut" onClick={() => go('revisao')}>
          <span lang="ko">복습</span><strong>Revisão</strong><small>{dueCount ? `${dueCount} esperando você` : 'Tudo em dia por aqui'}</small>
        </button>
        <button type="button" className="shortcut" onClick={() => go('frases')}>
          <span lang="ko">말</span><strong>Frases Úteis</strong><small>Busca, áudio e favoritos</small>
        </button>
      </div>
    </section>
  )
}

function MissionRunner({ mission, onExit }: { mission: MissionConfig; onExit: () => void }) {
  const answerExercise = useAppStore((state) => state.answerExercise)
  const completeSession = useAppStore((state) => state.completeSession)
  const sound = useAppStore((state) => state.settings.sound)
  const showRoman = useAppStore((state) => state.settings.showRoman)
  const audioRate = useAppStore((state) => state.settings.audioRate)

  const [index, setIndex] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [built, setBuilt] = useState<string[]>([])
  const [typed, setTyped] = useState('')
  const [showHint, setShowHint] = useState(false)
  const [audioUnavailable, setAudioUnavailable] = useState(false)
  const [firstTryCorrect, setFirstTryCorrect] = useState(0)
  const [xpEarned, setXpEarned] = useState(0)
  const [finished, setFinished] = useState(false)
  const [bonusXp, setBonusXp] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const exercise = mission.exercises[index]
  const total = mission.exercises.length

  useEffect(() => { headingRef.current?.focus() }, [index, finished])

  if (total === 0) {
    return (
      <section className="card empty-state">
        <h1>Nada para treinar aqui ainda</h1>
        <p className="muted">Escolha uma lição ou favorite frases para montar uma missão.</p>
        <button type="button" className="btn btn-primary" onClick={onExit}>Voltar</button>
      </section>
    )
  }

  const evaluate = (correct: boolean, correctAnswer: string) => {
    const firstTry = attempts === 0
    const gained = answerExercise(exercise.itemId, exercise.id, correct, firstTry)
    setXpEarned((value) => value + gained)
    if (correct && firstTry) setFirstTryCorrect((value) => value + 1)
    setAttempts((value) => value + 1)
    feedbackTone(correct, sound)
    setFeedback({
      correct,
      message: correct
        ? firstTry ? `Isso! +${gained} XP` : `Agora foi! +${gained} XP`
        : `Quase. A resposta é: ${correctAnswer}`,
    })
  }

  const next = () => {
    setFeedback(null)
    setSelected(null)
    setBuilt([])
    setTyped('')
    setShowHint(false)
    setAudioUnavailable(false)
    setAttempts(0)
    if (index + 1 >= total) {
      setBonusXp(completeSession({ lessonId: mission.lessonId, dailyMission: mission.dailyMission }))
      setFinished(true)
    } else {
      setIndex(index + 1)
    }
  }

  const retry = () => { setFeedback(null); setSelected(null); setBuilt([]) }

  if (finished) {
    const precision = Math.round((firstTryCorrect / total) * 100)
    return (
      <section className="card finish-card" aria-labelledby="finish-title">
        <span className="finish-mark" lang="ko" aria-hidden>잘했어요</span>
        <h1 id="finish-title" ref={headingRef} tabIndex={-1}>Missão concluída!</h1>
        <p className="lead">{mission.subtitle} ficou mais fácil. Continue amanhã para a revisão fazer efeito.</p>
        <dl className="stat-list finish-stats">
          <div><dt>XP da missão</dt><dd>+{xpEarned + bonusXp}</dd></div>
          <div><dt>Precisão de primeira</dt><dd>{precision}%</dd></div>
          <div><dt>Exercícios</dt><dd>{total}</dd></div>
        </dl>
        <button type="button" className="btn btn-primary btn-large" onClick={onExit}>Voltar para Hoje</button>
      </section>
    )
  }

  return (
    <section aria-labelledby="mission-title">
      <div className="mission-top">
        <button type="button" className="icon-btn" aria-label="Sair da missão" onClick={onExit}><X size={20} aria-hidden /></button>
        <div>
          <h1 id="mission-title" ref={headingRef} tabIndex={-1}>{mission.title}</h1>
          <p className="muted">{mission.subtitle} · exercício {index + 1} de {total}</p>
        </div>
        <span className="chip"><Zap size={16} aria-hidden /> +{xpEarned}</span>
      </div>
      <div className="progress-track" role="progressbar" aria-valuenow={index} aria-valuemin={0} aria-valuemax={total} aria-label="Progresso da missão">
        <span style={{ width: `${(index / total) * 100}%` }} />
      </div>

      <article className="card exercise-card">
        {exercise.kind === 'choice' && (
          <>
            <p className="exercise-prompt">{exercise.prompt}</p>
            {exercise.promptKo && (
              <div className="exercise-ko">
                <KoreanText ko={exercise.promptKo} roman={exercise.promptRoman} large />
                <AudioButton text={exercise.promptKo} />
              </div>
            )}
            <OptionGrid options={exercise.options} selected={selected} answer={exercise.answer} feedback={feedback}
              onPick={(option) => { setSelected(option); evaluate(option === exercise.answer, exercise.answer) }} />
          </>
        )}

        {exercise.kind === 'listening' && (
          <>
            <p className="exercise-prompt"><Headphones size={19} aria-hidden /> Ouça e escolha o significado</p>
            <button type="button" className="btn btn-primary btn-large listen-btn"
              onClick={() => setAudioUnavailable(!speakKorean(exercise.audioText, audioRate))}>
              <Volume2 size={20} aria-hidden /> Ouvir em coreano
            </button>
            {audioUnavailable && (
              <p className="audio-fallback-box">
                Áudio coreano indisponível neste navegador. Leia a frase:
                <span lang="ko" className="ko-inline"> {exercise.audioText}</span>
              </p>
            )}
            <OptionGrid options={exercise.options} selected={selected} answer={exercise.answer} feedback={feedback}
              onPick={(option) => { setSelected(option); evaluate(option === exercise.answer, exercise.answer) }} />
          </>
        )}

        {exercise.kind === 'hangul' && (
          <>
            <p className="exercise-prompt">Que som faz este bloco?</p>
            <div className="exercise-ko">
              <span lang="ko" className="hangul-hero">{exercise.char}</span>
              <AudioButton text={exercise.char} label={`Ouvir o som de ${exercise.char}`} />
            </div>
            <OptionGrid options={exercise.options} selected={selected} answer={exercise.answer} feedback={feedback}
              onPick={(option) => { setSelected(option); evaluate(option === exercise.answer, exercise.answer) }} />
          </>
        )}

        {exercise.kind === 'build_sentence' && (
          <>
            <p className="exercise-prompt">Monte a frase: “{exercise.promptPt}”</p>
            <div className="built-row" aria-label="Frase montada">
              {built.length === 0 && <span className="muted">Toque nos blocos na ordem certa</span>}
              {built.map((token, tokenIndex) => (
                <button key={`${token}-${tokenIndex}`} type="button" className="token chosen" lang="ko"
                  disabled={Boolean(feedback?.correct)}
                  onClick={() => setBuilt(built.filter((_, i) => i !== tokenIndex))}>
                  {token}
                </button>
              ))}
            </div>
            <div className="token-row" aria-label="Blocos disponíveis">
              {exercise.tokens.map((token, tokenIndex) => {
                const usedCount = built.filter((item) => item === token).length
                const totalCount = exercise.tokens.filter((item) => item === token).length
                const occurrence = exercise.tokens.slice(0, tokenIndex + 1).filter((item) => item === token).length
                const used = occurrence <= usedCount && usedCount <= totalCount
                return (
                  <button key={`${token}-${tokenIndex}`} type="button" className="token" lang="ko" disabled={used || Boolean(feedback?.correct)}
                    onClick={() => setBuilt([...built, token])}>
                    {token}
                  </button>
                )
              })}
            </div>
            {!feedback?.correct && (
              <div className="action-row">
                <button type="button" className="btn btn-ghost" onClick={() => setBuilt([])} disabled={built.length === 0}>
                  <RotateCcw size={17} aria-hidden /> Limpar
                </button>
                <button type="button" className="btn btn-primary" disabled={built.length !== exercise.answerTokens.length}
                  onClick={() => evaluate(built.join(' ') === exercise.answerTokens.join(' '), exercise.answerKo)}>
                  Conferir
                </button>
              </div>
            )}
          </>
        )}

        {exercise.kind === 'typing' && (
          <form onSubmit={(event) => { event.preventDefault(); if (typed.trim()) evaluate(typingMatches(typed, exercise.answerKo), exercise.answerKo) }}>
            <label className="exercise-prompt" htmlFor="typing-input">Digite em coreano: “{exercise.promptPt}”</label>
            {showRoman && <p className="muted">Pronúncia: {exercise.roman}</p>}
            <input id="typing-input" className="text-input ko-input" lang="ko" value={typed} autoComplete="off"
              placeholder="여기에 쓰세요" disabled={Boolean(feedback?.correct)}
              onChange={(event) => setTyped(event.target.value)} />
            {showHint && <p className="hint">Dica: começa com <span lang="ko">{exercise.answerKo.slice(0, 2)}</span></p>}
            {!feedback?.correct && (
              <div className="action-row">
                <button type="button" className="btn btn-ghost" onClick={() => setShowHint(true)}>Mostrar dica</button>
                <button type="button" className="btn btn-ghost" onClick={() => evaluate(false, exercise.answerKo)}>Não sei</button>
                <button type="submit" className="btn btn-primary" disabled={!typed.trim()}>Conferir</button>
              </div>
            )}
          </form>
        )}

        <div aria-live="polite">
          {feedback && (
            <div className={feedback.correct ? 'feedback ok' : 'feedback wrong'} role="status">
              <strong>{feedback.correct ? <Check size={19} aria-hidden /> : <X size={19} aria-hidden />} {feedback.message}</strong>
              <p>{exercise.explanation}</p>
              <div className="action-row">
                {!feedback.correct && exercise.kind !== 'typing' && (
                  <button type="button" className="btn btn-ghost" onClick={retry}>Tentar de novo</button>
                )}
                <button type="button" className="btn btn-primary" onClick={next}>
                  {index + 1 >= total ? 'Concluir missão' : 'Continuar'} <ChevronRight size={17} aria-hidden />
                </button>
              </div>
            </div>
          )}
        </div>
        {!feedback && <p className="muted small">Sem pressa: errar aqui é o que faz a revisão funcionar.</p>}
      </article>
    </section>
  )
}

function OptionGrid({ options, selected, answer, feedback, onPick }: {
  options: string[]
  selected: string | null
  answer: string
  feedback: { correct: boolean } | null
  onPick: (option: string) => void
}) {
  return (
    <div className="option-grid">
      {options.map((option) => {
        const isSelected = selected === option
        const state = feedback && isSelected ? (feedback.correct ? 'correct' : 'wrong') : ''
        const reveal = feedback && !feedback.correct && option === answer ? 'reveal' : ''
        return (
          <button key={option} type="button" className={`option ${state} ${reveal}`}
            disabled={Boolean(feedback?.correct)} aria-pressed={isSelected} onClick={() => onPick(option)}>
            <span lang={/[\u3131-\uD79D]/.test(option) ? 'ko' : undefined}>{option}</span>
          </button>
        )
      })}
    </div>
  )
}

function HangulView({ startMission }: { startMission: (mission: MissionConfig) => void }) {
  const progress = useAppStore((state) => state.progress)
  const [tab, setTab] = useState<HangulItem['kind']>('consoante')
  const [selectedId, setSelectedId] = useState(hangulItems[0].id)
  const items = hangulItems.filter((item) => item.kind === tab)
  const selected = hangulItems.find((item) => item.id === selectedId) ?? items[0]
  const selectedStat = progress.itemStats[selected.id]
  const selectedMastery = selectedStat?.mastery ?? 0

  const train = () => {
    const pool = seededShuffle(items, `${todayKey()}-${tab}`).slice(0, 6)
    startMission({ title: 'Hangul Lab', subtitle: `Treino de ${tab}s`, exercises: exercisesForHangul(pool, `hangul-${tab}-${todayKey()}`) })
  }

  return (
    <section aria-labelledby="hangul-title">
      <p className="eyebrow">Hangul Lab</p>
      <h1 id="hangul-title" className="page-title"><span lang="ko">한글</span> sem mistério.</h1>
      <p className="lead">O coreano se lê em blocos. Aprenda os sons, monte sílabas e comece a ler de verdade.</p>

      <div className="tabs" role="tablist" aria-label="Tipo de item do Hangul">
        {(['consoante', 'vogal', 'silaba'] as const).map((kind) => (
          <button key={kind} type="button" role="tab" aria-selected={tab === kind}
            className={tab === kind ? 'tab active' : 'tab'}
            onClick={() => { setTab(kind); setSelectedId(hangulItems.find((item) => item.kind === kind)?.id ?? selectedId) }}>
            {kind === 'consoante' ? 'Consoantes' : kind === 'vogal' ? 'Vogais' : 'Sílabas'}
          </button>
        ))}
      </div>

      <div className="hangul-layout">
        <div className="hangul-grid">
          {items.map((item) => {
            const stat = progress.itemStats[item.id]
            const label = masteryLabel(stat?.mastery ?? 0, Boolean(stat))
            return (
              <button key={item.id} type="button" className={item.id === selected.id ? 'hangul-card active' : 'hangul-card'}
                aria-pressed={item.id === selected.id} onClick={() => setSelectedId(item.id)}>
                <span lang="ko" className="hangul-char">{item.char}</span>
                <span className="hangul-sound">{item.sound}</span>
                <span className={`mastery-dot ${label}`} aria-label={`Estado: ${label}`} />
              </button>
            )
          })}
        </div>

        <article className="card hangul-detail" aria-live="polite">
          <div className="card-head">
            <span lang="ko" className="hangul-hero">{selected.char}</span>
            <AudioButton text={selected.exampleKo} label={`Ouvir ${selected.exampleKo}`} />
          </div>
          <p className="translation">Som: <strong>{selected.sound}</strong> · {selected.name}</p>
          <KoreanText ko={selected.exampleKo} roman={selected.exampleRoman} large />
          <p className="translation">{selected.examplePt}</p>
          <p className="muted">{selected.tip}</p>
          <div className="progress-track" role="progressbar" aria-valuenow={selectedMastery} aria-valuemin={0} aria-valuemax={100} aria-label="Domínio deste item">
            <span style={{ width: `${selectedMastery}%` }} />
          </div>
          <p className="muted">Domínio: {selectedMastery}% · {masteryLabel(selectedMastery, Boolean(selectedStat))}</p>
          <button type="button" className="btn btn-primary" onClick={train}>
            <Sparkles size={18} aria-hidden /> Treinar {tab}s
          </button>
        </article>
      </div>
    </section>
  )
}

function TrailsView({ go, startMission }: { go: (view: View) => void; startMission: (mission: MissionConfig) => void }) {
  const progress = useAppStore((state) => state.progress)
  return (
    <section aria-labelledby="trails-title">
      <p className="eyebrow">Trilhas</p>
      <h1 id="trails-title" className="page-title">Situações reais, <span lang="ko">바로</span> agora.</h1>
      <p className="lead">Sete trilhas curtas para falar coreano útil desde a primeira semana.</p>
      <div className="unit-list">
        {units.map((unit, unitIndex) => {
          const done = unit.lessons.filter((lesson) => progress.completedLessons[lesson.id]).length
          return (
            <article key={unit.id} className="card unit-card">
              <div className="unit-head">
                <span className="unit-badge" style={{ background: unit.color }} lang="ko">{unit.hangul}</span>
                <div>
                  <h2>{unitIndex + 1}. {unit.title}</h2>
                  <p className="muted">{unit.subtitle}</p>
                </div>
                <span className="chip">{done}/3</span>
              </div>
              <div className="lesson-list">
                {unit.lessons.map((lesson) => {
                  const completed = Boolean(progress.completedLessons[lesson.id])
                  return (
                    <button key={lesson.id} type="button" className="lesson-row"
                      onClick={() => startMission({ title: unit.title, subtitle: lesson.title, exercises: exercisesForLesson(lesson), lessonId: lesson.id })}>
                      <span className={completed ? 'lesson-check done' : 'lesson-check'} aria-hidden>
                        {completed ? <Check size={17} /> : <Play size={15} />}
                      </span>
                      <span className="lesson-text"><strong>{lesson.title}</strong><small>{lesson.goal}</small></span>
                      <ChevronRight size={18} aria-hidden />
                    </button>
                  )
                })}
              </div>
            </article>
          )
        })}
      </div>
      <button type="button" className="btn btn-ghost" onClick={() => go('frases')}>
        <MessageCircle size={18} aria-hidden /> Abrir Frases Úteis
      </button>
    </section>
  )
}

function PhrasesView({ startMission }: { startMission: (mission: MissionConfig) => void }) {
  const progress = useAppStore((state) => state.progress)
  const toggleFavorite = useAppStore((state) => state.toggleFavorite)
  const [query, setQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('todas')
  const [onlyFavorites, setOnlyFavorites] = useState(false)

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return phrases.filter((phrase) => {
      if (unitFilter !== 'todas' && phrase.unitId !== unitFilter) return false
      if (onlyFavorites && !progress.favorites.includes(phrase.id)) return false
      if (!normalized) return true
      return [phrase.ko, phrase.roman, phrase.pt, phrase.context].some((field) => field.toLowerCase().includes(normalized))
    })
  }, [query, unitFilter, onlyFavorites, progress.favorites])

  const trainFavorites = () => {
    const ids = progress.favorites.filter((id) => phraseById.has(id)).slice(0, 4)
    const fallback = phrases.slice(0, 4 - ids.length).map((phrase) => phrase.id)
    startMission({
      title: 'Frases favoritas',
      subtitle: ids.length ? 'Suas frases escolhidas' : 'Aquecimento com frases essenciais',
      exercises: exercisesForPhrases([...ids, ...fallback], `favoritas-${todayKey()}`),
    })
  }

  return (
    <section aria-labelledby="phrases-title">
      <p className="eyebrow">Frases Úteis</p>
      <h1 id="phrases-title" className="page-title">Fale <span lang="ko">지금</span>, agora.</h1>
      <p className="lead">Busque, ouça, favorite e treine as frases que resolvem sua vida.</p>

      <div className="toolbar">
        <label className="search-box">
          <Search size={18} aria-hidden />
          <span className="sr-only">Buscar frase</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar em português, coreano ou romanização" />
        </label>
        <label className="select-box">
          <span className="sr-only">Categoria</span>
          <select value={unitFilter} onChange={(event) => setUnitFilter(event.target.value)}>
            <option value="todas">Todas as categorias</option>
            {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.title}</option>)}
          </select>
        </label>
        <button type="button" className={onlyFavorites ? 'btn btn-primary' : 'btn btn-ghost'} aria-pressed={onlyFavorites}
          onClick={() => setOnlyFavorites(!onlyFavorites)}>
          <Star size={17} aria-hidden /> Favoritas ({progress.favorites.length})
        </button>
        <button type="button" className="btn btn-lime" onClick={trainFavorites}>
          <Play size={17} aria-hidden /> Treinar favoritas
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <h2>Nenhuma frase por aqui</h2>
          <p className="muted">Tente outra busca ou favorite frases tocando na estrela.</p>
        </div>
      ) : (
        <div className="phrase-grid">
          {filtered.map((phrase) => {
            const favorite = progress.favorites.includes(phrase.id)
            return (
              <article key={phrase.id} className="card phrase-card">
                <div className="card-head">
                  <KoreanText ko={phrase.ko} roman={phrase.roman} large />
                  <div className="card-actions">
                    <AudioButton text={phrase.ko} />
                    <button type="button" className={favorite ? 'icon-btn favorite active' : 'icon-btn favorite'}
                      aria-label={favorite ? `Desfavoritar ${phrase.ko}` : `Favoritar ${phrase.ko}`}
                      aria-pressed={favorite} onClick={() => toggleFavorite(phrase.id)}>
                      <Star size={20} aria-hidden fill={favorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
                <p className="translation">{phrase.pt}</p>
                <p className="muted">{phrase.context}</p>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

function ReviewView({ go }: { go: (view: View) => void }) {
  const progress = useAppStore((state) => state.progress)
  const gradeReview = useAppStore((state) => state.gradeReview)
  const [queue, setQueue] = useState<string[] | null>(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)
  const [graded, setGraded] = useState(0)

  const dueIds = Object.entries(progress.srs).filter(([, srs]) => isDue(srs)).map(([id]) => id)
  const today = progress.history[todayKey()] ?? { xp: 0, answers: 0, correct: 0 }
  const errorIds = Object.entries(progress.itemStats)
    .filter(([, stat]) => stat.attempts > stat.correct)
    .sort((a, b) => (b[1].attempts - b[1].correct) - (a[1].attempts - a[1].correct))
    .map(([id]) => id)
  const favoriteIds = progress.favorites.filter((id) => phraseById.has(id))

  const start = (ids: string[]) => {
    setQueue(seededShuffle(ids, `${todayKey()}-${ids.length}`).slice(0, 10))
    setIndex(0); setRevealed(false); setXpEarned(0); setGraded(0)
  }

  if (queue && index < queue.length) {
    const item = itemLabel(queue[index])
    if (!item) return null
    const grade = (value: ReviewGrade) => {
      setXpEarned((xp) => xp + gradeReview(queue[index], value))
      setGraded((count) => count + 1)
      setRevealed(false)
      setIndex(index + 1)
    }
    return (
      <section aria-labelledby="review-title">
        <p className="eyebrow">Revisão inteligente</p>
        <h1 id="review-title" className="page-title">Cartão {index + 1} de {queue.length}</h1>
        <div className="progress-track" role="progressbar" aria-valuenow={index} aria-valuemin={0} aria-valuemax={queue.length} aria-label="Progresso da revisão">
          <span style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <article className="card flashcard">
          <div className="card-head">
            <KoreanText ko={item.ko} roman={item.roman} large />
            <AudioButton text={item.ko} />
          </div>
          {revealed ? (
            <>
              <p className="translation">{item.pt}</p>
              <p className="muted">{item.context}</p>
              <p className="exercise-prompt">Como foi lembrar?</p>
              <div className="grade-grid">
                <button type="button" className="btn grade again" onClick={() => grade('again')}>Errei<small>volta em 10 min</small></button>
                <button type="button" className="btn grade hard" onClick={() => grade('hard')}>Difícil<small>volta amanhã</small></button>
                <button type="button" className="btn grade good" onClick={() => grade('good')}>Bom<small>espaça mais</small></button>
                <button type="button" className="btn grade easy" onClick={() => grade('easy')}>Fácil<small>espaça bem mais</small></button>
              </div>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-large" onClick={() => setRevealed(true)}>Mostrar resposta</button>
          )}
        </article>
        <button type="button" className="btn btn-ghost" onClick={() => setQueue(null)}>Parar revisão</button>
      </section>
    )
  }

  return (
    <section aria-labelledby="review-title">
      <p className="eyebrow">Revisão</p>
      <h1 id="review-title" className="page-title"><span lang="ko">복습</span> na hora certa.</h1>
      <p className="lead">O NURI traz de volta o que você está prestes a esquecer. Poucos cartões, memória longa.</p>

      {queue && graded > 0 && (
        <div className="card finish-mini" role="status">
          <strong>Revisão concluída!</strong>
          <span>{graded} cartões · +{xpEarned} XP</span>
        </div>
      )}

      <div className="grid-2">
        <article className="card">
          <h2>Pendentes agora</h2>
          <p className="big-number">{dueIds.length}</p>
          <p className="muted">{dueIds.length ? 'Sessão curta de até 10 cartões.' : 'Nada vencido. Faça uma missão para gerar novas revisões.'}</p>
          {dueIds.length > 0 ? (
            <button type="button" className="btn btn-primary btn-large" onClick={() => start(dueIds)}>
              <Play size={18} aria-hidden /> Revisar agora
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => go('trilhas')}>Fazer uma lição</button>
          )}
        </article>
        <article className="card">
          <h2>Hoje</h2>
          <dl className="stat-list">
            <div><dt>Respostas</dt><dd>{today.answers}</dd></div>
            <div><dt>Precisão</dt><dd>{today.answers ? `${Math.round((today.correct / today.answers) * 100)}%` : '—'}</dd></div>
            <div><dt>Erros para reforçar</dt><dd>{errorIds.length}</dd></div>
            <div><dt>Favoritas</dt><dd>{favoriteIds.length}</dd></div>
          </dl>
        </article>
      </div>

      <h2 className="section-title">Treinos rápidos</h2>
      <div className="shortcut-grid">
        <button type="button" className="shortcut" disabled={errorIds.length === 0} onClick={() => start(errorIds)}>
          <span lang="ko">실수</span><strong>Erros recentes</strong><small>{errorIds.length ? `${errorIds.length} itens` : 'Sem erros registrados'}</small>
        </button>
        <button type="button" className="shortcut" disabled={favoriteIds.length === 0} onClick={() => start(favoriteIds)}>
          <span lang="ko">별</span><strong>Favoritas</strong><small>{favoriteIds.length ? `${favoriteIds.length} frases` : 'Favorite frases primeiro'}</small>
        </button>
        <button type="button" className="shortcut" onClick={() => start(phrases.map((phrase) => phrase.id))}>
          <span lang="ko">말</span><strong>Frases</strong><small>Cartões variados</small>
        </button>
        <button type="button" className="shortcut" onClick={() => start(hangulItems.map((item) => item.id))}>
          <span lang="ko">글</span><strong>Hangul</strong><small>Letras e sílabas</small>
        </button>
      </div>
    </section>
  )
}

function ProgressView() {
  const progress = useAppStore((state) => state.progress)
  const level = levelFromXp(progress.xp)
  const streak = currentStreak(progress.activeDays)
  const totals = Object.values(progress.history).reduce(
    (acc, day) => ({ answers: acc.answers + day.answers, correct: acc.correct + day.correct }),
    { answers: 0, correct: 0 },
  )
  const studied = Object.keys(progress.itemStats).length
  const mastered = Object.values(progress.itemStats).filter((stat) => stat.mastery >= 70).length
  const weekKeys = lastNDayKeys(7)
  const weekData = weekKeys.map((key) => ({
    dia: new Date(`${key}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
    xp: progress.history[key]?.xp ?? 0,
  }))
  const weekXp = weekData.reduce((sum, day) => sum + day.xp, 0)
  const hangulMastery = Math.round(
    hangulItems.reduce((sum, item) => sum + (progress.itemStats[item.id]?.mastery ?? 0), 0) / hangulItems.length,
  )

  return (
    <section aria-labelledby="progress-title">
      <p className="eyebrow">Progresso</p>
      <h1 id="progress-title" className="page-title">Seu coreano está <span lang="ko">자라고</span> crescendo.</h1>
      <p className="lead">Nível {level.level} · {progress.xp} XP · sequência de {streak} {streak === 1 ? 'dia' : 'dias'}.</p>

      <div className="stat-cards">
        <article className="card stat-card"><span>XP total</span><strong>{progress.xp}</strong><small>{level.intoLevel}/100 para o próximo nível</small></article>
        <article className="card stat-card"><span>Precisão geral</span><strong>{totals.answers ? `${Math.round((totals.correct / totals.answers) * 100)}%` : '—'}</strong><small>{totals.answers} respostas</small></article>
        <article className="card stat-card"><span>Itens estudados</span><strong>{studied}</strong><small>{mastered} dominados</small></article>
        <article className="card stat-card"><span>Domínio de Hangul</span><strong>{hangulMastery}%</strong><small>média dos 40 itens</small></article>
      </div>

      <article className="card">
        <div className="card-head"><h2>XP dos últimos 7 dias</h2><span className="chip">{weekXp} XP</span></div>
        {weekXp === 0 ? (
          <p className="muted">Ainda sem XP esta semana. Uma missão de 5 minutos já acende este gráfico.</p>
        ) : (
          <div className="chart-box" role="img" aria-label={`Gráfico de XP da semana, total de ${weekXp} XP`}>
            <Suspense fallback={<p className="muted">Carregando gráfico…</p>}>
              <WeekChart data={weekData} />
            </Suspense>
          </div>
        )}
      </article>

      <h2 className="section-title">Domínio por trilha</h2>
      <div className="unit-progress-list">
        {units.map((unit) => {
          const phraseIds = phrases.filter((phrase) => phrase.unitId === unit.id).map((phrase) => phrase.id)
          const mastery = Math.round(phraseIds.reduce((sum, id) => sum + (progress.itemStats[id]?.mastery ?? 0), 0) / phraseIds.length)
          const done = unit.lessons.filter((lesson) => progress.completedLessons[lesson.id]).length
          return (
            <article key={unit.id} className="card unit-progress">
              <span className="unit-badge small" style={{ background: unit.color }} lang="ko">{unit.hangul}</span>
              <div className="unit-progress-text">
                <strong>{unit.title}</strong>
                <small>{done}/3 lições · domínio {mastery}%</small>
                <div className="progress-track" role="progressbar" aria-valuenow={mastery} aria-valuemin={0} aria-valuemax={100} aria-label={`Domínio em ${unit.title}`}>
                  <span style={{ width: `${mastery}%` }} />
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <p className="muted">Lições concluídas: {Object.keys(progress.completedLessons).length} de {lessons.length}. Próxima: {lessons.find((lesson) => !progress.completedLessons[lesson.id])?.title ?? 'todas concluídas, parabéns!'}</p>
    </section>
  )
}

function SettingsView({ setToast }: { setToast: (message: string) => void }) {
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const exportBackup = useAppStore((state) => state.exportBackup)
  const importBackup = useAppStore((state) => state.importBackup)
  const resetAll = useAppStore((state) => state.resetAll)
  const fileRef = useRef<HTMLInputElement>(null)
  const [voiceOk, setVoiceOk] = useState(koreanVoiceAvailable)

  useEffect(() => {
    const update = () => setVoiceOk(koreanVoiceAvailable())
    update()
    window.speechSynthesis?.addEventListener?.('voiceschanged', update)
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', update)
  }, [])

  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nuri-backup-${todayKey()}.json`
    link.click()
    URL.revokeObjectURL(url)
    setToast('Backup exportado. Guarde o arquivo em lugar seguro.')
  }

  const importFile = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!window.confirm('Importar este backup substitui todo o progresso atual. Continuar?')) return
      const result = importBackup(parsed)
      setToast(result.ok ? 'Backup importado com sucesso.' : `Não importei: ${result.error} Seu progresso atual foi mantido.`)
    } catch {
      setToast('Não importei: arquivo JSON inválido. Seu progresso atual foi mantido.')
    }
  }

  const reset = () => {
    if (!window.confirm('Apagar todo o progresso, XP, favoritos e revisões?')) return
    if (!window.confirm('Tem certeza? Isso não pode ser desfeito sem um backup exportado.')) return
    resetAll()
    setToast('Progresso apagado. Um novo Dia 1 começa agora.')
  }

  return (
    <section aria-labelledby="settings-title">
      <p className="eyebrow">Configurações</p>
      <h1 id="settings-title" className="page-title">Do seu jeito.</h1>

      <article className="card settings-card">
        <h2>Aparência e leitura</h2>
        <label className="field">
          <span>Tema</span>
          <select value={settings.theme} onChange={(event) => updateSettings({ theme: event.target.value as typeof settings.theme })}>
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
            <option value="system">Seguir o aparelho</option>
          </select>
        </label>
        <label className="switch-row">
          <span><strong>Romanização</strong><small>Mostra a pronúncia em letras latinas. Desligue quando quiser ler só Hangul.</small></span>
          <input type="checkbox" checked={settings.showRoman} onChange={(event) => updateSettings({ showRoman: event.target.checked })} />
        </label>
        <label className="switch-row">
          <span><strong>Som de feedback</strong><small>Bip curto ao acertar ou errar.</small></span>
          <input type="checkbox" checked={settings.sound} onChange={(event) => updateSettings({ sound: event.target.checked })} />
        </label>
      </article>

      <article className="card settings-card">
        <h2>Áudio em coreano</h2>
        <p className="muted">{voiceOk ? 'Voz coreana disponível neste navegador.' : 'Sem voz coreana neste navegador: o NURI mostra a frase escrita como alternativa e nunca finge o áudio.'}</p>
        <label className="field">
          <span>Velocidade da fala: {settings.audioRate.toFixed(2)}x</span>
          <input type="range" min={0.5} max={1.2} step={0.05} value={settings.audioRate}
            onChange={(event) => updateSettings({ audioRate: Number(event.target.value) })} />
        </label>
        <button type="button" className="btn btn-ghost" onClick={() => {
          if (!speakKorean('안녕하세요. 한국어를 공부해요.', settings.audioRate)) setToast('Áudio coreano indisponível neste navegador.')
        }}>
          <Volume2 size={18} aria-hidden /> Testar áudio
        </button>
      </article>

      <article className="card settings-card">
        <h2>Seus dados</h2>
        <p className="muted">O progresso fica salvo neste navegador, sem conta e sem servidor. Exporte um backup para trocar de aparelho ou se proteger de limpeza do navegador.</p>
        <div className="action-row">
          <button type="button" className="btn btn-primary" onClick={download}><Download size={18} aria-hidden /> Exportar backup</button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={18} aria-hidden /> Importar backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Escolher arquivo de backup"
            onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file); event.target.value = '' }} />
        </div>
        <hr />
        <button type="button" className="btn btn-danger" onClick={reset}><Trash2 size={18} aria-hidden /> Apagar todo o progresso</button>
      </article>
    </section>
  )
}
