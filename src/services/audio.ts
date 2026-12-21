// Áudio em coreano via SpeechSynthesis. Nunca usa voz em português
// para simular coreano: sem voz ko-KR, retorna false e a UI mostra
// o fallback visual discreto.

export function koreanVoiceAvailable(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return true // ainda carregando; tentamos com lang ko-KR
  return voices.some((voice) => voice.lang.toLowerCase().startsWith('ko'))
}

export function speakKorean(text: string, rate = 0.9): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  const voices = window.speechSynthesis.getVoices()
  const koreanVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith('ko'))
  if (voices.length > 0 && !koreanVoice) return false
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text.replace(/[.!?]/g, ''))
  utterance.lang = 'ko-KR'
  if (koreanVoice) utterance.voice = koreanVoice
  utterance.rate = Math.min(1.2, Math.max(0.5, rate))
  window.speechSynthesis.speak(utterance)
  return true
}

let audioContext: AudioContext | null = null

/** Bip curto de feedback (acerto/erro), respeitando a configuração de som. */
export function feedbackTone(correct: boolean, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return
  try {
    audioContext ??= new AudioContext()
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.frequency.value = correct ? 880 : 220
    gain.gain.setValueAtTime(0.08, audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.18)
    oscillator.connect(gain).connect(audioContext.destination)
    oscillator.start()
    oscillator.stop(audioContext.currentTime + 0.2)
  } catch {
    // Som é opcional; nunca quebra a missão.
  }
}
