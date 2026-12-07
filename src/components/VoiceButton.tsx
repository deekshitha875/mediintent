/**
 * VoiceButton — Web Speech API mic for the intent bar.
 * en-IN language. Interim results shown live; final transcript auto-runs.
 */
import { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';

type Props = {
  onTranscript: (text: string, final: boolean) => void;
  disabled?: boolean;
};

type SpeechRecognitionEvent = {
  results: { [i: number]: { [j: number]: { transcript: string }; isFinal: boolean } };
  resultIndex: number;
};

// Feature detection
const SpeechRecognition =
  (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
    .SpeechRecognition ??
  (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
    .webkitSpeechRecognition;

export default function VoiceButton({ onTranscript, disabled }: Props) {
  const [state, setState] = useState<'idle' | 'listening' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const recognitionRef = useRef<unknown>(null);

  if (!SpeechRecognition) {
    return (
      <button disabled title="Voice input not supported in this browser"
        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed flex-shrink-0 mt-0.5">
        <MicOff className="w-4 h-4" />
      </button>
    );
  }

  function startListening() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition = new (SpeechRecognition as any)();
    recognition.continuous    = false;
    recognition.interimResults = true;
    recognition.lang          = 'en-IN';

    recognition.onstart = () => setState('listening');

    // Fix 3: auto-trigger no-speech error after 6s silence
    const silenceTimer = setTimeout(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any)?.stop();
      setErrorMsg('No speech detected. Please try again.');
      setState('error');
      setTimeout(() => { setState('idle'); setErrorMsg(''); }, 3000);
    }, 6000);

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      clearTimeout(silenceTimer);
      let interim = '';
      for (let i = e.resultIndex; i < Object.keys(e.results).length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          onTranscript(t, true);
          return;
        }
        interim += t;
      }
      onTranscript(interim, false);
    };

    recognition.onerror = (e: { error: string }) => {
      clearTimeout(silenceTimer);
      setState('error');
      if (e.error === 'not-allowed') setErrorMsg('Microphone permission denied. Please allow mic access in your browser.');
      else if (e.error === 'no-speech') setErrorMsg('No speech detected. Please try again.');
      else if (e.error === 'network') setErrorMsg('Network error during voice recognition. Check your connection.');
      else setErrorMsg(`Voice error: ${e.error}. Try again.`);
      setTimeout(() => { setState('idle'); setErrorMsg(''); }, 3500);
    };

    recognition.onend = () => {
      clearTimeout(silenceTimer);
      setState('idle');
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  function stopListening() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (recognitionRef.current as any)?.stop();
    setState('idle');
  }

  function toggle() {
    if (state === 'listening') stopListening();
    else startListening();
  }

  const title = state === 'listening'
    ? 'Listening… click to stop'
    : state === 'error'
      ? errorMsg
      : 'Click to speak';

  return (
    <button
      onClick={toggle}
      disabled={disabled}
      title={title}
      className={`p-2.5 rounded-xl border flex-shrink-0 mt-0.5 transition-all ${
        state === 'listening'
          ? 'border-red-400 bg-red-50 text-red-500 animate-pulse'
          : state === 'error'
            ? 'border-amber-300 bg-amber-50 text-amber-500'
            : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-blue-300 hover:text-blue-600'
      } disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      {state === 'listening'
        ? <Loader2 className="w-4 h-4 animate-spin" />
        : <Mic className="w-4 h-4" />
      }
    </button>
  );
}
