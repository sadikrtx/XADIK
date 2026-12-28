import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AmbientMusicEngine } from '../utils/ambientMusicEngine';

const SOUND_STORAGE_KEY = 'xadik_ui_sound_v1';
const MUSIC_STORAGE_KEY = 'xadik_bg_music_v1';

export type SoundToneKind = 'click' | 'primary' | 'success';

interface SoundContextValue {
  enabled: boolean;
  musicEnabled: boolean;
  /** True only when user has enabled sound+music, interacted once, and tab is visible */
  musicPlaying: boolean;
  toggleSound: () => void;
  toggleMusic: () => void;
  /** Smoothly duck ambient music (e.g. during Xona voice playback or call) */
  setMusicDuck: (sourceId: string, ducked: boolean) => void;
  /** Exact Prompt 40 v2 WebAudio tone generator */
  playTone: (kind?: SoundToneKind) => void;
  /** Legacy alias kept for existing callers — hover is strictly silent per Prompt 40 v2 */
  playTick: (kind: 'hover' | 'click') => void;
}

const SoundContext = createContext<SoundContextValue>({
  enabled: false,
  musicEnabled: true,
  musicPlaying: false,
  toggleSound: () => {},
  toggleMusic: () => {},
  setMusicDuck: () => {},
  playTone: () => {},
  playTick: () => {},
});

function readSavedSoundPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function readSavedMusicPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(MUSIC_STORAGE_KEY);
    if (val === '0') return false;
    return true;
  } catch {
    return true;
  }
}

const PRIMARY_SELECTOR =
  '.bg-gradient-accent, [data-sound-primary], button[type="submit"], [data-testid="launch-live-demo-btn"], [data-testid="empty-demo-book-btn"]';

export function SoundProvider({ children }: { children: ReactNode }) {
  // Master sound always DEFAULTS OFF; remember explicit user toggle in localStorage
  const [enabled, setEnabled] = useState<boolean>(() => readSavedSoundPref());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => readSavedMusicPref());
  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);

  const enabledRef = useRef<boolean>(enabled);
  const musicEnabledRef = useRef<boolean>(musicEnabled);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const musicEngineRef = useRef<AmbientMusicEngine | null>(null);
  const duckSourcesRef = useRef<Set<string>>(new Set());
  const userGestureSeenRef = useRef<boolean>(false);
  const lastClickAtRef = useRef<number>(0);
  const lastClickElRef = useRef<Element | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
  }, [musicEnabled]);

  const ensureMusicEngine = useCallback((): AmbientMusicEngine => {
    if (!musicEngineRef.current) {
      musicEngineRef.current = new AmbientMusicEngine();
    }
    return musicEngineRef.current;
  }, []);

  const ensureContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined' || !userGestureSeenRef.current) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      try {
        audioCtxRef.current = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const startMusicIfAllowed = useCallback(
    (fadeInSec = 1.5) => {
      if (!enabledRef.current || !musicEnabledRef.current) return;
      if (!userGestureSeenRef.current) return;
      if (typeof document !== 'undefined' && document.hidden) return;

      const ctx = ensureContext();
      if (!ctx) return;
      const engine = ensureMusicEngine();
      engine.setDucked(duckSourcesRef.current.size > 0);

      const begin = () => {
        if (!enabledRef.current || !musicEnabledRef.current) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        if (ctx.state !== 'running') return;
        engine.start(ctx, fadeInSec);
        setMusicPlaying(true);
      };

      if (ctx.state === 'suspended') {
        void ctx.resume().then(begin).catch(() => {});
      } else {
        begin();
      }
    },
    [ensureContext, ensureMusicEngine]
  );

  const stopMusic = useCallback((fadeOutSec = 0.6) => {
    musicEngineRef.current?.stop(fadeOutSec);
    setMusicPlaying(false);
  }, []);

  const setMusicDuck = useCallback((sourceId: string, ducked: boolean) => {
    const set = duckSourcesRef.current;
    if (ducked) {
      set.add(sourceId);
    } else {
      set.delete(sourceId);
    }
    musicEngineRef.current?.setDucked(set.size > 0);
  }, []);

  /**
   * Play a synthesized soft UI tone via WebAudio only (zero external audio files):
   * - click:   sine+triangle blend, ~660Hz, attack 5ms, decay 80ms, gain <=0.12, gentle lowpass
   * - primary: sine+triangle blend, ~520Hz, attack 5ms, decay 100ms, gain <=0.14, gentle lowpass
   * - success: two soft tones 660Hz -> 880Hz
   */
  const playTone = useCallback(
    (kind: SoundToneKind = 'click') => {
      if (!enabledRef.current) return;
      const ctx = ensureContext();
      if (!ctx) return;

      const fire = () => {
        if (!enabledRef.current || ctx.state !== 'running') return;
        try {
          const now = ctx.currentTime;

          const playVoice = (
            freq: number,
            startOffset: number,
            decaySec: number,
            peakGain: number,
            cutoffHz: number
          ) => {
            const t0 = now + startOffset;
            const oscSine = ctx.createOscillator();
            const oscTri = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const mixTri = ctx.createGain();
            const master = ctx.createGain();

            oscSine.type = 'sine';
            oscSine.frequency.setValueAtTime(freq, t0);

            oscTri.type = 'triangle';
            oscTri.frequency.setValueAtTime(freq, t0);

            // Subtle warmth blend: mostly sine + gentle triangle harmonic
            mixTri.gain.setValueAtTime(0.3, t0);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(cutoffHz, t0);
            filter.Q.setValueAtTime(0.6, t0);

            master.gain.setValueAtTime(0.0001, t0);
            master.gain.linearRampToValueAtTime(peakGain, t0 + 0.005);
            master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.005 + decaySec);

            oscSine.connect(filter);
            oscTri.connect(mixTri);
            mixTri.connect(filter);
            filter.connect(master);
            master.connect(ctx.destination);

            oscSine.start(t0);
            oscTri.start(t0);
            oscSine.stop(t0 + 0.015 + decaySec);
            oscTri.stop(t0 + 0.015 + decaySec);
          };

          if (kind === 'success') {
            playVoice(660, 0, 0.09, 0.1, 2400);
            playVoice(880, 0.095, 0.12, 0.11, 2600);
          } else if (kind === 'primary') {
            playVoice(520, 0, 0.1, 0.12, 2000);
          } else {
            playVoice(660, 0, 0.08, 0.1, 2200);
          }
        } catch {
          // Silently ignore WebAudio scheduling issues
        }
      };

      if (ctx.state === 'suspended') {
        void ctx.resume().then(fire).catch(() => {});
      } else {
        fire();
      }
    },
    [ensureContext]
  );

  const playTick = useCallback(
    (kind: 'hover' | 'click') => {
      // Prompt 40 v2: strictly NO hover sound
      if (kind !== 'click') return;
      playTone('click');
    },
    [playTone]
  );

  const toggleSound = useCallback(() => {
    userGestureSeenRef.current = true;
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (next) {
      // Immediately play one soft sample tone so user confirms sound is ON
      playTone('click');
      // If music preference is ON, fade ambient pad in over 1.5s
      if (musicEnabledRef.current) {
        startMusicIfAllowed(1.5);
      }
    } else {
      // Master OFF: silence clicks instantly & fade music out smoothly
      stopMusic(0.35);
    }
  }, [playTone, startMusicIfAllowed, stopMusic]);

  const toggleMusic = useCallback(() => {
    userGestureSeenRef.current = true;
    const currentlyActive = enabledRef.current && musicEnabledRef.current;
    const nextMusic = !currentlyActive;

    musicEnabledRef.current = nextMusic;
    setMusicEnabled(nextMusic);
    try {
      window.localStorage.setItem(MUSIC_STORAGE_KEY, nextMusic ? '1' : '0');
    } catch {
      // ignore storage errors
    }

    if (nextMusic) {
      // If master sound was OFF, enable it so turning music ON plays immediately (this click is the gesture)
      if (!enabledRef.current) {
        enabledRef.current = true;
        setEnabled(true);
        try {
          window.localStorage.setItem(SOUND_STORAGE_KEY, '1');
        } catch {
          // ignore storage errors
        }
      }
      startMusicIfAllowed(1.5);
    } else {
      // Music OFF: fade out 600ms, keep master sound ON so click tones stay
      stopMusic(0.6);
    }
  }, [startMusicIfAllowed, stopMusic]);

  // Pause ambient music when tab hidden, resume with fade-in when visible (if enabled & gesture seen)
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        stopMusic(0.35);
      } else if (enabledRef.current && musicEnabledRef.current && userGestureSeenRef.current) {
        startMusicIfAllowed(1.5);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [startMusicIfAllowed, stopMusic]);

  // Single delegated click listener — buttons, nav links, tabs, accordions, cards, chips, wishlist, chat, back-to-top
  // Also starts ambient music on the VERY FIRST click/tap anywhere if sound + music are enabled (never autoplay)
  useEffect(() => {
    const onPointerDown = () => {
      userGestureSeenRef.current = true;
      if (enabledRef.current && audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
    };

    const onClick = (event: MouseEvent) => {
      userGestureSeenRef.current = true;
      if (!enabledRef.current) return;
      if (!(event.target instanceof Element)) return;

      const isToggleControl = Boolean(
        event.target.closest('[data-sound-toggle], [data-music-toggle]')
      );

      // Start ambient music on first click/tap anywhere (unless clicking the music/sound toggles directly)
      if (musicEnabledRef.current && !isToggleControl) {
        startMusicIfAllowed(1.5);
      }

      if (isToggleControl) return;

      const el = event.target.closest(
        'button, a, [role="button"], [role="tab"], [data-sound-click]'
      );
      if (!el) return;
      if (el instanceof HTMLButtonElement && el.disabled) return;

      const now = performance.now();
      if (now - lastClickAtRef.current < 60 && (el === lastClickElRef.current || now - lastClickAtRef.current < 35)) {
        return;
      }
      lastClickAtRef.current = now;
      lastClickElRef.current = el;

      const isPrimary = el.matches(PRIMARY_SELECTOR);
      playTone(isPrimary ? 'primary' : 'click');
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('click', onClick, { passive: true, capture: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('click', onClick, { capture: true });
      musicEngineRef.current?.destroy();
      musicEngineRef.current = null;
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [playTone, startMusicIfAllowed]);

  return (
    <SoundContext.Provider
      value={{
        enabled,
        musicEnabled,
        musicPlaying,
        toggleSound,
        toggleMusic,
        setMusicDuck,
        playTone,
        playTick,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  return useContext(SoundContext);
}
