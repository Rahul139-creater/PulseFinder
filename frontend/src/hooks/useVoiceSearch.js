import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export function useVoiceSearch(onTranscript) {
  const { i18n } = useTranslation();
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const latestTextRef = useRef('');

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  function finishListening() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
    const finalText = latestTextRef.current.trim();
    if (finalText && onTranscript) {
      onTranscript(finalText);
    }
    latestTextRef.current = '';
  }

  function startListening() {
    if (listening) {
      finishListening();
      return;
    }
    if (!SpeechRecognition) {
      setVoiceError('Voice search is not supported in this browser.');
      return;
    }
    setVoiceError('');
    latestTextRef.current = '';

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = i18n.language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      // Safety auto-finish if user doesn't speak within 8s
      timerRef.current = setTimeout(finishListening, 8000);
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0]?.transcript || '';
      }
      latestTextRef.current = combined.trim();

      // Wait 3.5 seconds after user finishes speaking before applying
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(finishListening, 3500);
    };

    recognition.onerror = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setListening(false);
      if (!latestTextRef.current) {
        setVoiceError('Could not hear clearly. Please try again.');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  }

  return {
    listening,
    voiceError,
    supported: Boolean(SpeechRecognition),
    startListening,
  };
}
