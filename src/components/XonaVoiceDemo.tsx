import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CalendarCheck,
  Clock,
  Languages,
  MessageSquareText,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../context/SoundContext';
import { subscribeScroll } from '../utils/scrollHub';
import {
  MOTION_EASE,
  MagneticCta,
  WordMaskTitle,
  useIsStaticMotion,
} from './MotionPrimitives';

type VoicePhase =
  | 'idle'
  | 'permission-prompt'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'text-fallback'
  | 'ended';

interface TranscriptLine {
  id: string;
  sender: 'visitor' | 'ai' | 'system';
  text: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MAX_CALL_SECONDS = 120;

/** 28 symmetric-organic waveform bar base heights (24–32 requested, animated via scaleY ONLY) */
const WAVE_BARS = [
  14, 22, 30, 18, 36, 26, 44, 32, 48, 28, 52, 38, 56, 42,
  56, 38, 52, 28, 48, 32, 44, 26, 36, 18, 30, 22, 16, 12,
];

function sanitizeVoiceEndpoint(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'wss:' ||
      parsed.protocol === 'ws:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface XonaVoiceDemoProps {
  variant?: 'section' | 'card';
  /** Optional test/override endpoint (otherwise reads live settings.voiceDemoUrl) */
  endpointOverride?: string;
}

export function XonaVoiceDemo({ variant = 'section', endpointOverride }: XonaVoiceDemoProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const { enabled: soundEnabled, setMusicDuck } = useSound();
  const staticMotion = useIsStaticMotion();

  const endpointUrl = sanitizeVoiceEndpoint(endpointOverride ?? settings.voiceDemoUrl);
  const isConnectedEndpointConfigured = Boolean(endpointUrl);

  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [micDeniedNote, setMicDeniedNote] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [sendingText, setSendingText] = useState(false);

  // Interactive visual preview state (NO autoplay audio ever!)
  const [orbHovered, setOrbHovered] = useState(false);
  const [previewListening, setPreviewListening] = useState(false);
  const [mockMuted, setMockMuted] = useState(false);
  const [mockTimerSec, setMockTimerSec] = useState(14);
  const [mockLineStep, setMockLineStep] = useState(1);

  const sessionIdRef = useRef<string>(`xona-${Date.now().toString(36)}`);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<VoicePhase>('idle');
  phaseRef.current = phase;
  const sectionRef = useRef<HTMLElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);
  const [inView, setInView] = useState(true);

  // Existing demo lines ONLY — zero invented claims or prices
  const existingPreviewLines = useMemo<TranscriptLine[]>(
    () =>
      lang === 'bn'
        ? [
            {
              id: 'm1',
              sender: 'visitor',
              text: 'দাম কত বা অর্ডার কীভাবে করবো?',
            },
            {
              id: 'm2',
              sender: 'ai',
              text: 'কাস্টমারের প্রশ্নের উত্তর ও অর্ডার নেওয়ার জন্য বাংলা-সাপোর্টেড ভয়েস AI।',
            },
            {
              id: 'm3',
              sender: 'system',
              text: 'সর্বোচ্চ ২ মিনিটের ফ্রি লাইভ সেশন · টাইপ ফলব্যাক চালু',
            },
          ]
        : [
            {
              id: 'm1',
              sender: 'visitor',
              text: 'Speak in Bangla or English…',
            },
            {
              id: 'm2',
              sender: 'ai',
              text: 'Bangla-ready voice AI designed to answer customer questions and capture orders naturally.',
            },
            {
              id: 'm3',
              sender: 'system',
              text: 'Free 2-minute live session · Text fallback available',
            },
          ],
    [lang]
  );

  // Off-screen IntersectionObserver pauses all orb/waveform/ring/timer loops
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll parallax for giant ghost word "জোনা"
  useEffect(() => {
    if (staticMotion || variant !== 'section') return;
    return subscribeScroll(() => {
      const el = sectionRef.current;
      const ghost = ghostRef.current;
      if (!el || !ghost) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;
      const offset = (rect.top - window.innerHeight * 0.45) * 0.08;
      const clamped = Math.max(-48, Math.min(48, offset));
      ghost.style.transform = `translate3d(-50%, ${clamped.toFixed(1)}px, 0)`;
    });
  }, [staticMotion, variant]);

  const isCallActive =
    phase === 'connecting' ||
    phase === 'listening' ||
    phase === 'speaking' ||
    phase === 'text-fallback';

  // Gentle mock preview timer + one-by-one transcript line reveal when idle & in view
  useEffect(() => {
    if (isCallActive || !inView || staticMotion) return;
    const tInterval = window.setInterval(() => {
      setMockTimerSec((prev) => (prev + 1) % MAX_CALL_SECONDS);
    }, 1000);
    const lInterval = window.setInterval(() => {
      setMockLineStep((prev) => (prev >= existingPreviewLines.length ? 1 : prev + 1));
    }, 3200);
    return () => {
      window.clearInterval(tInterval);
      window.clearInterval(lInterval);
    };
  }, [isCallActive, inView, staticMotion, existingPreviewLines.length]);

  const appendLine = useCallback((sender: TranscriptLine['sender'], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscript((prev) => [
      ...prev.slice(-30),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, sender, text: clean },
    ]);
  }, []);

  const cleanupMediaAndConnections = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // Ignore
      }
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupMediaAndConnections();
      setMusicDuck('xona-voice', false);
    };
  }, [cleanupMediaAndConnections, setMusicDuck]);

  // Smoothly duck background music (~18%) while Xona voice demo is active or speaking
  useEffect(() => {
    const shouldDuck = isCallActive || previewListening;
    setMusicDuck('xona-voice', shouldDuck);
  }, [isCallActive, previewListening, setMusicDuck]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript]);

  // Auto-end live call after 2 minutes (120 seconds)
  useEffect(() => {
    if (!isCallActive) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= MAX_CALL_SECONDS) {
          cleanupMediaAndConnections();
          setPhase('ended');
          appendLine(
            'system',
            lang === 'bn'
              ? '২ মিনিটের ডেমো কল শেষ হয়েছে — আপনার ব্যবসার জন্য পুরো Xona AI সেটআপ দেখতে ডেমো বুক করুন।'
              : 'The 2-minute demo session has ended — book a demo to see the full Xona AI setup for your business.'
          );
          return MAX_CALL_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isCallActive, cleanupMediaAndConnections, appendLine, lang]);

  const speakAiReply = useCallback(
    (replyText: string, audioUrl?: string) => {
      appendLine('ai', replyText);
      const isTextOnly = phaseRef.current === 'text-fallback';
      if (isTextOnly) return;

      setPhase('speaking');
      // Respect user sound toggle & mute strictly — never autoplay without permission
      if (!soundEnabled || mockMuted) {
        window.setTimeout(() => {
          if (phaseRef.current === 'speaking') setPhase('listening');
        }, 1200);
        return;
      }

      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.onended = () => {
          if (phaseRef.current === 'speaking') setPhase('listening');
        };
        audio.onerror = () => {
          if (phaseRef.current === 'speaking') setPhase('listening');
        };
        void audio.play().catch(() => {
          if (phaseRef.current === 'speaking') setPhase('listening');
        });
        return;
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(replyText);
          utter.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
          utter.onend = () => {
            if (phaseRef.current === 'speaking') setPhase('listening');
          };
          utter.onerror = () => {
            if (phaseRef.current === 'speaking') setPhase('listening');
          };
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Fall through cleanly
        }
      }

      window.setTimeout(() => {
        if (phaseRef.current === 'speaking') setPhase('listening');
      }, 1500);
    },
    [appendLine, lang, soundEnabled, mockMuted]
  );

  const sendMessageToEndpoint = useCallback(
    async (userText: string) => {
      if (!endpointUrl) return;
      const clean = userText.trim();
      if (!clean) return;

      setStatusError(null);
      appendLine('visitor', clean);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        try {
          wsRef.current.send(
            JSON.stringify({
              type: 'user_message',
              text: clean,
              lang,
              sessionId: sessionIdRef.current,
            })
          );
          return;
        } catch {
          // Fall through
        }
      }

      if (endpointUrl.startsWith('http://') || endpointUrl.startsWith('https://')) {
        setSendingText(true);
        try {
          const res = await fetch(endpointUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: clean,
              text: clean,
              lang,
              sessionId: sessionIdRef.current,
            }),
          });

          if (res.status === 429 || res.status === 503) {
            setStatusError(
              lang === 'bn'
                ? 'এখন অনেকেই Xona ডেমো ব্যবহার করছেন (রেট-লিমিট) — কিছুক্ষণ পর চেষ্টা করুন অথবা ডেমো বুক করুন।'
                : 'Xona demo is currently busy (rate limit reached) — please try again shortly or book a demo.'
            );
            return;
          }

          if (!res.ok) {
            setStatusError(
              lang === 'bn'
                ? 'Xona ডেমো সার্ভারে সংযোগ করা যাচ্ছে না — একটু পর চেষ্টা করুন অথবা ডেমো বুক করুন।'
                : 'Could not reach the Xona demo server — please try again shortly or book a demo.'
            );
            return;
          }

          const contentType = res.headers.get('content-type') || '';
          let replyText = '';
          let audioUrl: string | undefined;

          if (contentType.includes('application/json')) {
            const data = (await res.json()) as Record<string, unknown>;
            replyText =
              (typeof data.reply === 'string' && data.reply) ||
              (typeof data.text === 'string' && data.text) ||
              (typeof data.message === 'string' && data.message) ||
              (typeof data.answer === 'string' && data.answer) ||
              '';
            if (typeof data.audioUrl === 'string' && data.audioUrl.trim()) {
              audioUrl = data.audioUrl.trim();
            }
          } else {
            replyText = (await res.text()).trim();
          }

          if (replyText) {
            speakAiReply(replyText, audioUrl);
          } else {
            setStatusError(
              lang === 'bn'
                ? 'ডেমো সার্ভার থেকে উত্তর পাওয়া যায়নি — সরাসরি ডেমো বুক করুন।'
                : 'No response returned from the demo endpoint — please book a live demo.'
            );
          }
        } catch {
          setStatusError(
            lang === 'bn'
              ? 'Xona ডেমো সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে — নেটওয়ার্ক যাচাই করুন বা ডেমো বুক করুন।'
              : 'Connection to the Xona demo endpoint failed — please check your network or book a demo.'
          );
        } finally {
          setSendingText(false);
        }
      } else {
        setStatusError(
          lang === 'bn'
            ? 'ভয়েস সংযোগ বিচ্ছিন্ন হয়েছে — আবার চেষ্টা করুন।'
            : 'Voice connection closed — please reconnect.'
        );
      }
    },
    [endpointUrl, appendLine, lang, speakAiReply]
  );

  const startSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) return;

    try {
      const rec = new RecCtor();
      rec.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal && result[0]?.transcript) {
            void sendMessageToEndpoint(result[0].transcript);
          }
        }
      };
      rec.onerror = (err) => {
        if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
          setMicDeniedNote(true);
          setPhase('text-fallback');
        }
      };
      rec.onend = () => {
        if (phaseRef.current === 'listening' && recognitionRef.current === rec) {
          try {
            rec.start();
          } catch {
            // Ignore browser restart throttle
          }
        }
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      // Browser without SpeechRecognition can still type or use WS stream
    }
  }, [lang, sendMessageToEndpoint]);

  const connectVoiceSession = useCallback(async () => {
    if (!endpointUrl) return;
    setStatusError(null);
    setMicDeniedNote(false);
    setElapsedSec(0);
    setTranscript([]);
    sessionIdRef.current = `xona-${Date.now().toString(36)}`;
    setPhase('connecting');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('NO_MIC_API');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
    } catch {
      setMicDeniedNote(true);
      setPhase('text-fallback');
      return;
    }

    if (endpointUrl.startsWith('ws://') || endpointUrl.startsWith('wss://')) {
      try {
        const ws = new WebSocket(endpointUrl);
        wsRef.current = ws;
        ws.onopen = () => {
          setPhase('listening');
          startSpeechRecognition();
        };
        ws.onmessage = (evt) => {
          try {
            const payload = JSON.parse(String(evt.data)) as Record<string, unknown>;
            const reply =
              (typeof payload.reply === 'string' && payload.reply) ||
              (typeof payload.text === 'string' && payload.text) ||
              (typeof payload.message === 'string' && payload.message) ||
              '';
            const audioUrl = typeof payload.audioUrl === 'string' ? payload.audioUrl : undefined;
            if (reply) speakAiReply(reply, audioUrl);
          } catch {
            const raw = String(evt.data || '').trim();
            if (raw) speakAiReply(raw);
          }
        };
        ws.onerror = () => {
          setStatusError(
            lang === 'bn'
              ? 'ভয়েস সার্ভার এখন ব্যস্ত বা সংযোগ হয়নি — নিচে টাইপ করুন অথবা ডেমো বুক করুন।'
              : 'Voice server is busy or unavailable — try again shortly or book a demo.'
          );
          setPhase('text-fallback');
        };
        ws.onclose = () => {
          if (phaseRef.current === 'listening' || phaseRef.current === 'speaking') {
            setPhase('ended');
          }
        };
      } catch {
        setStatusError(
          lang === 'bn'
            ? 'ভয়েস সার্ভারে সংযোগ করা যায়নি — একটু পর চেষ্টা করুন।'
            : 'Could not connect to the voice endpoint.'
        );
        setPhase('text-fallback');
      }
      return;
    }

    setPhase('listening');
    startSpeechRecognition();
  }, [endpointUrl, lang, speakAiReply, startSpeechRecognition]);

  const handlePrimaryTap = () => {
    if (!isConnectedEndpointConfigured) {
      openDemoModal('Xona Voice Demo (XADIK AI)');
      return;
    }
    setStatusError(null);
    setPhase('permission-prompt');
  };

  /** Optional visual "শুনুন" tap on the orb: amplifies waveform; only speaks if soundEnabled AND !mockMuted */
  const handleOrbTap = () => {
    if (isCallActive) return;
    const next = !previewListening;
    setPreviewListening(next);
    if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
      return;
    }
    // Strictly NEVER autoplay audio — only speak on explicit tap AND sound toggle ON
    if (next && soundEnabled && !mockMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          lang === 'bn'
            ? 'কাস্টমারের প্রশ্নের উত্তর ও অর্ডার নেওয়ার জন্য বাংলা-সাপোর্টেড ভয়েস AI।'
            : 'Bangla-ready voice AI designed to answer customer questions and capture orders naturally.'
        );
        utter.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
        utter.onend = () => setPreviewListening(false);
        utter.onerror = () => setPreviewListening(false);
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore
      }
    }
  };

  const handleEndCall = () => {
    cleanupMediaAndConnections();
    setPreviewListening(false);
    setPhase('ended');
  };

  const handleReset = () => {
    cleanupMediaAndConnections();
    setPreviewListening(false);
    setPhase('idle');
    setStatusError(null);
    setMicDeniedNote(false);
    setElapsedSec(0);
    setTranscript([]);
  };

  const handleTextSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!textInput.trim() || sendingText) return;
    const msg = textInput;
    setTextInput('');
    await sendMessageToEndpoint(msg);
  };

  const stateLabel = (() => {
    if (phase === 'connecting') return lang === 'bn' ? 'সংযোগ হচ্ছে…' : 'Connecting…';
    if (phase === 'listening') return lang === 'bn' ? 'শুনছি…' : 'Listening…';
    if (phase === 'speaking') return lang === 'bn' ? 'বলছি…' : 'Speaking…';
    if (phase === 'text-fallback') return lang === 'bn' ? 'টেক্সট ডেমো চালু' : 'Text Demo Active';
    if (phase === 'ended') return lang === 'bn' ? 'কল শেষ হয়েছে' : 'Session Ended';
    if (previewListening) return lang === 'bn' ? 'শুনুন' : 'Listening';
    return isConnectedEndpointConfigured
      ? lang === 'bn'
        ? 'ভয়েস ডেমো প্রস্তুত'
        : 'Voice Demo Ready'
      : lang === 'bn'
        ? 'বুকিংয়ের মাধ্যমে লাইভ ডেমো'
        : 'Live Demo by Booking';
  })();

  const waveStrong =
    orbHovered || previewListening || phase === 'listening' || phase === 'speaking';

  const featureBullets = useMemo(
    () => [
      {
        icon: Languages,
        label:
          lang === 'bn'
            ? 'বাংলা ও ইংরেজি দুই ভাষাতেই স্বাভাবিক কথোপকথন'
            : 'Natural conversation in both Bangla and English',
      },
      {
        icon: Clock,
        label:
          lang === 'bn'
            ? 'সর্বোচ্চ ২ মিনিটের ফ্রি লাইভ সেশন ও ১-টু-১ ডেমো'
            : 'Free 2-minute live session & 1-on-1 walkthrough',
      },
      {
        icon: MessageSquareText,
        label:
          lang === 'bn'
            ? 'মাইক্রোফোন না থাকলেও টেক্সট ফলব্যাক সাপোর্ট'
            : 'Instant text fallback when microphone is off',
      },
    ],
    [lang]
  );

  const displayTimer = isCallActive
    ? formatTimer(elapsedSec)
    : formatTimer(staticMotion ? 14 : mockTimerSec);

  const visibleMockLines = staticMotion
    ? existingPreviewLines.slice(0, 2)
    : existingPreviewLines.slice(0, mockLineStep);

  /* RIGHT COLUMN: Layered Voice Orb + 28-bar Waveform + Overlapping Call Mock Glass Card */
  const voiceVisual = (
    <div
      className={`relative mx-auto flex w-full max-w-[440px] flex-col items-center ${
        inView ? '' : 'demo-loop-paused'
      }`}
    >
      {/* Interactive Orb Stage */}
      <button
        type="button"
        onClick={handleOrbTap}
        onMouseEnter={() => setOrbHovered(true)}
        onMouseLeave={() => setOrbHovered(false)}
        aria-label={lang === 'bn' ? 'জোনা ভয়েস অর্ব প্রিভিউ — শুনুন' : 'Xona voice orb preview'}
        className="group relative flex h-[220px] w-[220px] cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] sm:h-[256px] sm:w-[256px]"
      >
        {/* 3 Concentric Expanding Pulse Rings */}
        {[0, 0.9, 1.8].map((delaySec, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{ animationDelay: `${delaySec}s` }}
            className={`pointer-events-none absolute rounded-full border ${
              idx === 0
                ? 'inset-3 border-[#2DD4BF]/45'
                : idx === 1
                  ? 'inset-0 border-[#22D3EE]/35'
                  : '-inset-3 border-[#2DD4BF]/25'
            } ${waveStrong ? 'xona-concentric-ring-active' : 'xona-concentric-ring'}`}
          />
        ))}

        {/* Soft Radial Aura Backdrop */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 rounded-full opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(45,212,191,0.34) 0%, rgba(34,211,238,0.12) 45%, transparent 72%)',
          }}
        />

        {/* Core Multi-layered Gradient Sphere */}
        <span
          className={`xona-orb-core relative flex h-[138px] w-[138px] flex-col items-center justify-center rounded-full shadow-[0_0_64px_rgba(45,212,191,0.42),inset_0_2px_18px_rgba(255,255,255,0.45)] transition-transform duration-300 group-hover:scale-105 sm:h-[156px] sm:w-[156px]`}
          style={{
            background:
              'radial-gradient(circle at 30% 26%, #CCFBF1 0%, #2DD4BF 38%, #0EA5E9 74%, #0B192C 100%)',
          }}
        >
          {/* Specular inner highlight arc */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[10px] rounded-full border border-white/25"
          />
          {phase === 'speaking' ? (
            <Volume2 className="h-11 w-11 text-[#0B0F14]" strokeWidth={2.2} aria-hidden="true" />
          ) : phase === 'text-fallback' ? (
            <MicOff className="h-10 w-10 text-[#0B0F14]" strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Mic className="h-11 w-11 text-[#0B0F14]" strokeWidth={2.2} aria-hidden="true" />
          )}
          <span className="font-display mt-1 text-[11px] font-extrabold tracking-[0.06em] text-[#0B0F14]/88">
            {previewListening || phase === 'listening'
              ? lang === 'bn'
                ? 'শুনছে…'
                : 'LIVE'
              : lang === 'bn'
                ? 'শুনুন'
                : 'LISTEN'}
          </span>
        </span>
      </button>

      {/* 28-Bar Audio Waveform (transform: scaleY ONLY — stronger on hover/tap/speaking) */}
      <div
        aria-hidden="true"
        className={`mt-1 flex h-14 w-full max-w-[330px] items-center justify-center gap-[3.5px] sm:gap-[4px] ${
          waveStrong ? 'xona-wave-active' : ''
        }`}
      >
        {WAVE_BARS.map((heightPx, i) => (
          <span
            key={i}
            style={{
              height: `${heightPx}px`,
              animationDelay: `${((i * 0.07) % 1.2).toFixed(2)}s`,
            }}
            className="xona-wave-bar-live w-[3px] shrink-0 rounded-full bg-gradient-to-t from-[#2DD4BF] via-[#22D3EE] to-[#99F6E4]"
          />
        ))}
      </div>

      {/* Overlapping Call Mock Glass Card */}
      <motion.div
        initial={staticMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: staticMotion ? 0 : 0.48, delay: staticMotion ? 0 : 0.1, ease: MOTION_EASE }}
        className="glass-panel glass-panel-teal relative z-10 -mt-3 w-full max-w-[360px] rounded-[22px] border border-white/[0.1] p-4 shadow-[0_22px_54px_rgba(0,0,0,0.58)] sm:p-5"
      >
        {/* Top Row: Avatar with Pulse Ring + "জোনা" + Timer + Mini Sound-wave */}
        <div className="flex items-center justify-between gap-2.5 border-b border-white/[0.07] pb-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="xona-avatar-ring relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2DD4BF] to-[#0EA5E9] font-display text-[15px] font-extrabold text-[#0B0F14]">
              {lang === 'bn' ? 'জো' : 'X'}
            </div>
            <div className="min-w-0">
              <p className="font-display truncate text-[15px] font-extrabold text-[#F4F1EA]">
                {lang === 'bn' ? 'জোনা' : 'Xona'}
              </p>
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#2DD4BF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" aria-hidden="true" />
                <span className="truncate">{stateLabel}</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Mini Sound-wave Bars */}
            <div aria-hidden="true" className="flex h-4 items-center gap-[2px]">
              {[0.5, 0.9, 0.65, 1, 0.45].map((scale, i) => (
                <span
                  key={i}
                  style={{
                    height: `${Math.round(scale * 14)}px`,
                    animationDelay: `${i * 0.14}s`,
                  }}
                  className="xona-wave-mini-bar w-[2.5px] rounded-full bg-[#2DD4BF]"
                />
              ))}
            </div>
            <span className="rounded-md border border-white/[0.08] bg-[#0B0F14] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[#F4F1EA] tabular-nums">
              {displayTimer}
            </span>
          </div>
        </div>

        {/* Transcript Lines (one by one using EXISTING demo text only) */}
        <div className="mt-3.5 min-h-[112px] space-y-2 text-left">
          <AnimatePresence initial={false}>
            {visibleMockLines.map((line) => (
              <motion.div
                key={`${lang}-${line.id}`}
                initial={staticMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={staticMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: staticMotion ? 0 : 0.34, ease: MOTION_EASE }}
                className={`flex ${line.sender === 'visitor' ? 'justify-end' : 'justify-start'}`}
              >
                <p
                  className={`max-w-[92%] rounded-[12px] px-3 py-1.5 text-[12px] leading-[1.48] ${
                    line.sender === 'visitor'
                      ? 'bg-[#2DD4BF]/16 text-[#F4F1EA]'
                      : line.sender === 'ai'
                        ? 'border border-white/[0.07] bg-[#0B0F14]/90 text-[#F4F1EA]/92'
                        : 'text-[10.5px] font-medium text-[#E9A426]'
                  }`}
                >
                  {line.text}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Bottom Mock Controls: Mute + End Call with Pop Feedback */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
          <span className="text-[10.5px] font-medium text-[#9AA7B0]">
            {soundEnabled
              ? lang === 'bn'
                ? 'সাউন্ড চালু · ট্যাপে প্রিভিউ'
                : 'Sound ON · tap orb'
              : lang === 'bn'
                ? 'অডিও বন্ধ (উপরে টগল)'
                : 'Audio OFF (header toggle)'}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMockMuted((m) => !m)}
              aria-label={mockMuted ? (lang === 'bn' ? 'আনমিউট' : 'Unmute') : (lang === 'bn' ? 'মিউট' : 'Mute')}
              aria-pressed={mockMuted}
              className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-transform duration-150 hover:scale-105 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                mockMuted
                  ? 'border-[#E9A426]/45 bg-[#E9A426]/14 text-[#E9A426]'
                  : 'border-white/[0.12] bg-[#0B0F14] text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]'
              }`}
            >
              {mockMuted ? (
                <VolumeX className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={isCallActive ? handleEndCall : () => setPreviewListening(false)}
              aria-label={lang === 'bn' ? 'কল শেষ করুন' : 'End call'}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#F87171]/40 bg-[#F87171]/16 text-[#F87171] transition-transform duration-150 hover:scale-105 hover:bg-[#F87171]/25 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
            >
              <PhoneOff className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );

  /* LEFT COLUMN: Copy + Staggered Bullets + Magnetic Booking CTA + Real Call Flows */
  const copyAndControls = (
    <div className="flex flex-col items-start text-left">
      <motion.p
        initial={staticMotion ? false : { opacity: 0, scale: 0.92, y: 8 }}
        whileInView={{ opacity: 1, scale: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
        className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/28 bg-[#2DD4BF]/[0.08] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" aria-hidden="true" />
        <span>{lang === 'bn' ? 'Xona AI ভয়েস অ্যাসিস্ট্যান্ট' : 'Xona AI Voice Assistant'}</span>
      </motion.p>

      <WordMaskTitle
        as="h2"
        immediate={false}
        delay={0.05}
        text={
          lang === 'bn'
            ? 'Xona AI-এর সাথে সরাসরি কথা বলুন'
            : 'Talk Directly with Xona AI'
        }
        className="font-display mt-4 text-[clamp(1.85rem,3.9vw,2.75rem)] font-extrabold leading-[1.14] text-[#F4F1EA]"
      />

      <motion.p
        initial={staticMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: staticMotion ? 0 : 0.44, delay: staticMotion ? 0 : 0.12, ease: MOTION_EASE }}
        className="mt-3 max-w-[540px] text-[15.5px] leading-[1.7] text-[#9AA7B0]"
      >
        {lang === 'bn'
          ? 'কাস্টমারের প্রশ্নের উত্তর ও অর্ডার নেওয়ার জন্য বাংলা-সাপোর্টেড ভয়েস AI — নিজে পরীক্ষা করে দেখুন।'
          : 'Test our Bangla-ready voice AI designed to answer customer questions and capture orders naturally.'}
      </motion.p>

      {/* Staggered Feature Bullets with Icon Pop */}
      <ul className="mt-6 space-y-3">
        {featureBullets.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.li
              key={item.label}
              initial={staticMotion ? false : { opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{
                duration: staticMotion ? 0 : 0.36,
                delay: staticMotion ? 0 : 0.16 + idx * 0.08,
                ease: MOTION_EASE,
              }}
              className="flex items-start gap-3 text-[14.5px] leading-snug text-[#F4F1EA]/92"
            >
              <motion.span
                initial={staticMotion ? false : { scale: 0.65 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: staticMotion ? 0 : 0.32,
                  delay: staticMotion ? 0 : 0.18 + idx * 0.08,
                  ease: MOTION_EASE,
                }}
                className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] border border-[#2DD4BF]/28 bg-[#2DD4BF]/12 text-[#2DD4BF]"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </motion.span>
              <span className="pt-0.5">{item.label}</span>
            </motion.li>
          );
        })}
      </ul>

      {/* Clear State Pill + Live Timer */}
      <div
        role="status"
        aria-live="polite"
        className="mt-6 flex flex-wrap items-center gap-2.5 text-[13px] font-semibold"
      >
        <span
          className={`rounded-[10px] border px-3 py-1 ${
            phase === 'listening' || phase === 'speaking'
              ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/12 text-[#2DD4BF]'
              : phase === 'connecting'
                ? 'border-[#E9A426]/40 bg-[#E9A426]/12 text-[#E9A426]'
                : 'border-white/[0.1] bg-[#12181F] text-[#9AA7B0]'
          }`}
        >
          {stateLabel}
        </span>
        {isCallActive && (
          <span className="font-mono text-[13px] text-[#9AA7B0] tabular-nums">
            {formatTimer(elapsedSec)} / 02:00
          </span>
        )}
      </div>

      {/* Primary Action Area (Magnetic + Shine + Pulse Ring) */}
      {phase === 'idle' && (
        <div className="mt-6 flex w-full flex-col items-start gap-3">
          <MagneticCta className="inline-flex">
            <button
              type="button"
              onClick={handlePrimaryTap}
              data-testid="xona-voice-primary-btn"
              className="bg-gradient-accent btn-shine demo-cta-pulse relative inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-[15.5px] font-bold text-[#0B0F14] shadow-[0_10px_32px_rgba(45,212,191,0.34)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {isConnectedEndpointConfigured ? (
                <>
                  <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'কথা বলে দেখুন' : 'Talk to Xona'}</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'ভয়েস ডেমো বুক করুন' : 'Book Voice Demo'}</span>
                </>
              )}
            </button>
          </MagneticCta>

          <p className="max-w-[460px] text-[12.5px] leading-relaxed text-[#9AA7B0]">
            {isConnectedEndpointConfigured
              ? lang === 'bn'
                ? 'সর্বোচ্চ ২ মিনিটের ফ্রি লাইভ সেশন · মাইক্রোফোন না থাকলেও টাইপ করে কথা বলা যাবে'
                : 'Free 2-minute live session · Text fallback available if microphone is off'
              : lang === 'bn'
                ? 'লাইভ ভয়েস সার্ভার কানেক্ট করা না থাকলে সরাসরি ১-টু-১ ভয়েস ডেমো বুক করতে পারবেন।'
                : 'Book a live 1-on-1 walkthrough to experience Xona AI tailored to your business.'}
          </p>
        </div>
      )}

      {/* Polite Bangla Microphone Permission Explanation */}
      {phase === 'permission-prompt' && (
        <div className="mt-6 w-full max-w-[460px] rounded-[16px] border border-[#2DD4BF]/25 bg-[#0B0F14] p-5 text-left">
          <p className="font-display text-[15px] font-bold text-[#F4F1EA]">
            {lang === 'bn' ? 'মাইক্রোফোন অনুমতি প্রয়োজন' : 'Microphone Permission Needed'}
          </p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9AA7B0]">
            {lang === 'bn'
              ? 'Xona AI-এর সাথে কথা বলার জন্য ব্রাউজার আপনার মাইক্রোফোন ব্যবহারের অনুমতি চাইবে। অডিও শুধু এই ২ মিনিটের ডেমোর জন্য ব্যবহৃত হবে।'
              : 'Your browser will ask for microphone permission so you can speak with Xona AI. Audio is used only for this 2-minute demo.'}
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => void connectVoiceSession()}
              data-testid="xona-allow-mic-btn"
              className="bg-gradient-accent inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-4 py-2.5 text-[14px] font-bold text-[#0B0F14]"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'মাইক্রোফোন চালু করুন' : 'Enable Microphone'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMicDeniedNote(false);
                setElapsedSec(0);
                setTranscript([]);
                setPhase('text-fallback');
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.10] bg-[#12181F] px-4 py-2.5 text-[13.5px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              {lang === 'bn' ? 'টাইপ করে কথা বলুন' : 'Use Text Instead'}
            </button>
          </div>
        </div>
      )}

      {/* Mic Denied Notice */}
      {micDeniedNote && phase === 'text-fallback' && (
        <div
          role="status"
          className="mt-5 flex w-full max-w-[520px] items-start gap-2.5 rounded-[14px] border border-[#E9A426]/30 bg-[#E9A426]/10 px-4 py-3 text-left text-[13px] leading-relaxed text-[#E9A426]"
        >
          <MicOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lang === 'bn'
              ? 'মাইক্রোফোন অনুমতি দেওয়া হয়নি বা পাওয়া যায়নি — নিচে টাইপ করে একই Xona ডেমোর সাথে কথা বলুন।'
              : 'Microphone access was denied or unavailable — type below to chat with the same Xona demo.'}
          </span>
        </div>
      )}

      {/* Rate-limit / Busy Error Banner */}
      {statusError && (
        <div
          role="alert"
          className="mt-4 flex w-full max-w-[520px] flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-left text-[13px] text-[#F87171]"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusError}</span>
          </span>
          <button
            type="button"
            onClick={() => openDemoModal('Xona Voice Demo (XADIK AI)')}
            className="cursor-pointer text-[12px] font-bold text-[#F4F1EA] underline underline-offset-4"
          >
            {lang === 'bn' ? 'ডেমো বুক করুন' : 'Book Demo'}
          </button>
        </div>
      )}

      {/* Live Transcript Panel */}
      {(transcript.length > 0 || isCallActive) && (
        <div
          data-lenis-prevent
          className="no-scrollbar mt-5 max-h-[200px] w-full max-w-[520px] space-y-2.5 overflow-y-auto rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4 text-left"
        >
          {transcript.length === 0 ? (
            <p className="text-center text-[13px] text-[#9AA7B0]/75">
              {phase === 'text-fallback'
                ? lang === 'bn'
                  ? 'নিচে যেকোনো প্রশ্ন লিখে পাঠান — Xona এখানেই উত্তর দেবে।'
                  : 'Type any question below — Xona’s replies will appear here.'
                : lang === 'bn'
                  ? 'বাংলা বা ইংরেজিতে কথা বলুন — লাইভ ট্রান্সক্রিপ্ট এখানে দেখাবে…'
                  : 'Speak in Bangla or English — live transcript will appear here…'}
            </p>
          ) : (
            transcript.map((line) => (
              <div
                key={line.id}
                className={`flex flex-col ${
                  line.sender === 'visitor' ? 'items-end' : 'items-start'
                }`}
              >
                <span className="mb-0.5 text-[10.5px] font-semibold text-[#9AA7B0]">
                  {line.sender === 'visitor'
                    ? lang === 'bn'
                      ? 'আপনি'
                      : 'You'
                    : line.sender === 'ai'
                      ? 'Xona AI'
                      : lang === 'bn'
                        ? 'নোট'
                        : 'Note'}
                </span>
                <p
                  className={`max-w-[88%] rounded-[12px] px-3.5 py-2 text-[13.5px] leading-relaxed ${
                    line.sender === 'visitor'
                      ? 'bg-[#2DD4BF]/15 text-[#F4F1EA]'
                      : line.sender === 'ai'
                        ? 'border border-white/[0.06] bg-[#12181F] text-[#F4F1EA]'
                        : 'text-[#E9A426]'
                  }`}
                >
                  {line.text}
                </p>
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>
      )}

      {/* Text Input (shown in text-fallback AND active call) */}
      {isCallActive && (
        <form
          onSubmit={(e) => void handleTextSubmit(e)}
          className="mt-4 flex w-full max-w-[520px] items-center gap-2"
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'এখানে প্রশ্ন লিখুন (যেমন: দাম কত বা অর্ডার কীভাবে করবো?)'
                : 'Type a message to Xona…'
            }
            className="min-h-[46px] min-w-0 flex-1 rounded-[14px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sendingText || !textInput.trim()}
            aria-label={lang === 'bn' ? 'পাঠান' : 'Send'}
            className="bg-gradient-accent inline-flex h-[46px] w-[46px] shrink-0 cursor-pointer items-center justify-center rounded-[14px] text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      )}

      {/* Active Call Controls */}
      {isCallActive && (
        <button
          type="button"
          onClick={handleEndCall}
          data-testid="xona-end-call-btn"
          className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#F87171]/40 bg-[#F87171]/12 px-5 py-2.5 text-[14px] font-bold text-[#F87171] transition-colors hover:bg-[#F87171]/22"
        >
          <PhoneOff className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'কল শেষ করুন' : 'End Session'}</span>
        </button>
      )}

      {/* Ended State Controls */}
      {phase === 'ended' && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0B0F14] px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]"
          >
            <span>{lang === 'bn' ? 'আবার শুরু করুন' : 'Start Again'}</span>
          </button>
          <button
            type="button"
            onClick={() => openDemoModal('Xona Voice Demo (XADIK AI)')}
            className="bg-gradient-accent inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-[#0B0F14]"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ব্যবসার জন্য ডেমো বুক করুন' : 'Book Business Demo'}</span>
          </button>
        </div>
      )}
    </div>
  );

  const stageGrid = (
    <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
      <div className="min-w-0">{copyAndControls}</div>
      <div className="min-w-0">{voiceVisual}</div>
    </div>
  );

  if (variant === 'card') {
    return (
      <section ref={sectionRef} aria-label="Xona Voice Demo" className="mt-10">
        <div className="glass-panel relative overflow-hidden rounded-[26px] border border-white/[0.08] p-6 sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="quote-orb-drift-a pointer-events-none absolute -top-24 right-[-60px] h-[300px] w-[300px] rounded-full opacity-[0.18]"
            style={{
              background:
                'radial-gradient(circle, rgba(45, 212, 191, 0.8) 0%, rgba(34, 211, 238, 0.25) 45%, transparent 72%)',
            }}
          />
          {stageGrid}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="voice-demo"
      aria-label="Xona Voice Demo"
      className="relative overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] py-16 md:py-24"
    >
      {/* Drifting ambient background orbs (paused off-screen automatically) */}
      <div
        aria-hidden="true"
        className="quote-orb-drift-a pointer-events-none absolute -top-16 left-[-80px] h-[360px] w-[360px] rounded-full opacity-[0.16]"
        style={{
          background:
            'radial-gradient(circle, rgba(45,212,191,0.85) 0%, rgba(45,212,191,0.18) 50%, transparent 74%)',
        }}
      />
      <div
        aria-hidden="true"
        className="quote-orb-drift-b pointer-events-none absolute -bottom-20 right-[-80px] h-[380px] w-[380px] rounded-full opacity-[0.16]"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.85) 0%, rgba(14,165,233,0.2) 50%, transparent 74%)',
        }}
      />

      {/* Giant outlined ghost word "জোনা" with scroll parallax */}
      <span
        ref={ghostRef}
        aria-hidden="true"
        style={{ transform: 'translate3d(-50%, 0, 0)' }}
        className="ghost-word-bg font-display pointer-events-none absolute left-1/2 top-[12%] z-0 select-none whitespace-nowrap text-[clamp(4.5rem,17vw,13rem)] font-extrabold opacity-80"
      >
        {lang === 'bn' ? 'জোনা' : 'XONA'}
      </span>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        <div className="glass-panel relative overflow-hidden rounded-[28px] border border-white/[0.08] p-6 sm:p-8 lg:p-12">
          {stageGrid}
        </div>
      </div>
    </section>
  );
}
