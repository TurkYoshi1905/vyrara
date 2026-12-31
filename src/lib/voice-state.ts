const MIC_MUTED_KEY = 'vyrara:mic-muted'
const DEAFENED_KEY = 'vyrara:deafened'

export interface VoiceSnapshot {
  micMuted: boolean
  deafened: boolean
}

export interface VoiceState {
  micMuted: boolean
  deafened: boolean
  testMuted: boolean
  snapshot: VoiceSnapshot | null
  userOverride: boolean
}

type VoiceStateListener = (state: VoiceState) => void

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function persist(micMuted: boolean, deafened: boolean): void {
  try {
    localStorage.setItem(MIC_MUTED_KEY, micMuted ? '1' : '0')
    localStorage.setItem(DEAFENED_KEY, deafened ? '1' : '0')
  } catch {
    // Depolama kapalıysa durumu yalnızca bellekte tut.
  }
}

let state: VoiceState = {
  micMuted: readFlag(MIC_MUTED_KEY),
  deafened: readFlag(DEAFENED_KEY),
  testMuted: false,
  snapshot: null,
  userOverride: false,
}

const listeners = new Set<VoiceStateListener>()

function copyState(): VoiceState {
  return {
    ...state,
    snapshot: state.snapshot ? { ...state.snapshot } : null,
  }
}

function notify(): void {
  for (const listener of listeners) listener(copyState())
}

function update(patch: Partial<VoiceState>): void {
  state = { ...state, ...patch }
  notify()
}

export function getVoiceState(): VoiceState {
  return copyState()
}

export function subscribeVoiceState(listener: VoiceStateListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** UserPanel ile aynı semantik: sağır moddayken mikrofon açmak ikisini de sıfırlar. */
export function toggleMicMuted(): void {
  const userOverride = state.testMuted ? true : state.userOverride
  if (state.deafened) {
    persist(false, false)
    update({ micMuted: false, deafened: false, userOverride })
    return
  }
  const next = !state.micMuted
  persist(next, state.deafened)
  update({ micMuted: next, userOverride })
}

/** UserPanel ile aynı semantik: sağır modu mikrofon durumunu da birlikte sürer. */
export function toggleDeafened(): void {
  const userOverride = state.testMuted ? true : state.userOverride
  const next = !state.deafened
  persist(next, next)
  update({ deafened: next, micMuted: next, userOverride })
}

export function beginTestMute(): void {
  update({
    snapshot: state.snapshot ?? { micMuted: state.micMuted, deafened: state.deafened },
    testMuted: true,
    userOverride: false,
  })
}

export function endTestMute(): void {
  if (!state.userOverride && state.snapshot) {
    persist(state.snapshot.micMuted, state.snapshot.deafened)
    update({
      micMuted: state.snapshot.micMuted,
      deafened: state.snapshot.deafened,
      testMuted: false,
      snapshot: null,
      userOverride: false,
    })
    return
  }
  update({ testMuted: false, snapshot: null, userOverride: false })
}

export function isMicEffectivelyMuted(voiceState: VoiceState): boolean {
  return voiceState.micMuted || voiceState.deafened || voiceState.testMuted
}
