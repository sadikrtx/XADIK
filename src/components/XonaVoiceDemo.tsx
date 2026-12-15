import {
  AlertCircle,
  CalendarCheck,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';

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

  const endpointUrl = sanitizeVoiceEndpoint(endpointOverride ?? settings.voiceDemoUrl);
  const isConnectedEndpointConfigured = Boolean(endpointUrl);

  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [micDeniedNote, setMicDeniedNote] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [sendingText, setSendingText] = useState(false);

  const sessionIdRef = useRef<string>(`xona-${Date.now().toString(36)}`);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<VoicePhase>('idle');
  phaseRef.current = phase;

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
    return () => cleanupMediaAndConnections();
  }, [cleanupMediaAndConnections]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript]);

  // Auto-end after 2 minutes (120 seconds)
  useEffect(() => {
    const activeCall =
      phase === 'connecting' ||
      phase === 'listening' ||
      phase === 'speaking' ||
      phase === 'text-fallback';
    if (!activeCall) return;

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
  }, [phase, cleanupMediaAndConnections, appendLine, lang]);

  const speakAiReply = useCallback(
    (replyText: string, audioUrl?: string) => {
      appendLine('ai', replyText);
      const isTextOnly = phaseRef.current === 'text-fallback';
      if (isTextOnly) return;

      setPhase('speaking');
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
    [appendLine, lang]
  );

  const sendMessageToEndpoint = useCallback(
    async (userText: string) => {
      if (!endpointUrl) return;
      const clean = userText.trim();
      if (!clean) return;

      setStatusError(null);
      appendLine('visitor', clean);

      // WebSocket path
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
          // Fall through to friendly error
        }
      }

      // HTTP JSON endpoint path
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

    // 1. Request microphone permission politely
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

    // 2. Connect to configured Xona endpoint (WebSocket or HTTP)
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

    // HTTP endpoint ready — enter live listening state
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

  const handleEndCall = () => {
    cleanupMediaAndConnections();
    setPhase('ended');
  };

  const handleReset = () => {
    cleanupMediaAndConnections();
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

  const isCallActive =
    phase === 'connecting' ||
    phase === 'listening' ||
    phase === 'speaking' ||
    phase === 'text-fallback';

  const stateLabel = (() => {
    if (phase === 'connecting') return lang === 'bn' ? 'সংযোগ হচ্ছে…' : 'Connecting…';
    if (phase === 'listening') return lang === 'bn' ? 'শুনছি…' : 'Listening…';
    if (phase === 'speaking') return lang === 'bn' ? 'বলছি…' : 'Speaking…';
    if (phase === 'text-fallback') return lang === 'bn' ? 'টেক্সট ডেমো চালু' : 'Text Demo Active';
    if (phase === 'ended') return lang === 'bn' ? 'কল শেষ হয়েছে' : 'Session Ended';
    return isConnectedEndpointConfigured
      ? lang === 'bn'
        ? 'ভয়েস ডেমো প্রস্তুত'
        : 'Voice Demo Ready'
      : lang === 'bn'
        ? 'বুকিংয়ের মাধ্যমে লাইভ ডেমো'
        : 'Live Demo by Booking';
  })();

  const cardInner = (
    <div className="relative overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-8 lg:p-10">
      {/* Subtle radial atmosphere behind orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[320px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(45, 212, 191, 0.28) 0%, rgba(34, 211, 238, 0.1) 50%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-[680px] flex-col items-center text-center">
        <p className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#2DD4BF]">
          {lang === 'bn' ? 'Xona AI ভয়েস অ্যাসিস্ট্যান্ট' : 'Xona AI Voice Assistant'}
        </p>

        <h2 className="font-display mt-2.5 text-[clamp(1.65rem,3.6vw,2.35rem)] font-extrabold leading-[1.18] text-[#F4F1EA] [text-wrap:balance]">
          {lang === 'bn'
            ? 'Xona AI-এর সাথে সরাসরি কথা বলুন'
            : 'Talk Directly with Xona AI'}
        </h2>

        <p className="mt-2.5 max-w-[520px] text-[15px] leading-[1.65] text-[#9AA7B0]">
          {lang === 'bn'
            ? 'কাস্টমারের প্রশ্নের উত্তর ও অর্ডার নেওয়ার জন্য বাংলা-সাপোর্টেড ভয়েস AI — নিজে পরীক্ষা করে দেখুন।'
            : 'Test our Bangla-ready voice AI designed to answer customer questions and capture orders naturally.'}
        </p>

        {/* Animated Teal Voice Orb */}
        <div className="relative mt-8 mb-6 flex h-[156px] w-[156px] items-center justify-center sm:h-[172px] sm:w-[172px]">
          {/* Outer pulsing rings ONLY when actively listening or speaking */}
          {(phase === 'listening' || phase === 'speaking') && (
            <>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-full border border-[#2DD4BF]/45 ${
                  phase === 'speaking' ? 'voice-orb-ring-fast' : 'voice-orb-ring'
                }`}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-3 rounded-full border border-[#22D3EE]/40 ${
                  phase === 'speaking' ? 'voice-orb-ring-fast' : 'voice-orb-ring'
                }`}
                style={{ animationDelay: '0.45s' }}
              />
            </>
          )}

          {/* Core Orb */}
          <div
            className={`relative flex h-[116px] w-[116px] items-center justify-center rounded-full shadow-[0_0_50px_rgba(45,212,191,0.38)] transition-transform duration-300 sm:h-[128px] sm:w-[128px] ${
              phase === 'listening' || phase === 'speaking' ? 'voice-orb-breathe' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle at 32% 28%, #99F6E4 0%, #2DD4BF 42%, #0EA5E9 82%, #0B0F14 100%)',
            }}
          >
            {phase === 'speaking' ? (
              <Volume2 className="h-10 w-10 text-[#0B0F14]" strokeWidth={2.2} aria-hidden="true" />
            ) : phase === 'text-fallback' ? (
              <MicOff className="h-9 w-9 text-[#0B0F14]" strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Mic className="h-10 w-10 text-[#0B0F14]" strokeWidth={2.2} aria-hidden="true" />
            )}
          </div>
        </div>

        {/* Clear Explicit State Label + Timer */}
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-center gap-2.5 text-[13.5px] font-semibold"
        >
          <span
            className={`rounded-[10px] border px-3 py-1 ${
              phase === 'listening' || phase === 'speaking'
                ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                : phase === 'connecting'
                  ? 'border-[#E9A426]/40 bg-[#E9A426]/12 text-[#E9A426]'
                  : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0]'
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

        {/* Primary Action Area */}
        {phase === 'idle' && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={handlePrimaryTap}
              data-testid="xona-voice-primary-btn"
              className="bg-gradient-accent inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-[15.5px] font-bold text-[#0B0F14] shadow-[0_10px_32px_rgba(45,212,191,0.34)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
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

            <p className="max-w-[440px] text-[12.5px] leading-relaxed text-[#9AA7B0]">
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

        {/* Text Input (shown in text-fallback AND available during active call) */}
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

        {/* Active Call Controls (End Call) */}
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
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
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
    </div>
  );

  if (variant === 'card') {
    return (
      <section aria-label="Xona Voice Demo" className="mt-10">
        {cardInner}
      </section>
    );
  }

  return (
    <section
      id="voice-demo"
      aria-label="Xona Voice Demo"
      className="relative border-t border-white/[0.06] bg-[#0B0F14] py-14 md:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-5">{cardInner}</div>
    </section>
  );
}
