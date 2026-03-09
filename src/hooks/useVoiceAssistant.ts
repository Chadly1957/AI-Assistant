import { useCallback, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { aiService, type ConversationMessage } from '../services/AIService';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AssistantState = 'idle' | 'listening' | 'processing' | 'speaking';

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useVoiceAssistant() {
  const [state, setState] = useState<AssistantState>('idle');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState(false);

  // Accumulate the in-progress transcript so we can show it live.
  const transcriptRef = useRef('');

  // ── Permissions ────────────────────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      setHasPermission(result.granted);
    })();
  }, []);

  // ── STT Event Handlers ─────────────────────────────────────────────────────

  useSpeechRecognitionEvent('start', () => {
    setState('listening');
    transcriptRef.current = '';
  });

  useSpeechRecognitionEvent('result', (event) => {
    // Interim results update the live transcript; final result locks it.
    const transcript = event.results[0]?.transcript ?? '';
    transcriptRef.current = transcript;

    if (event.isFinal) {
      handleUserSpeech(transcript);
    }
  });

  useSpeechRecognitionEvent('end', () => {
    // If recognition ends without a final result (e.g. no speech detected),
    // only reset to idle if we're still in listening state.
    setState((prev) => (prev === 'listening' ? 'idle' : prev));
  });

  useSpeechRecognitionEvent('error', (event) => {
    setState('idle');
    // Ignore "no-speech" — the user just didn't say anything.
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      setError(`Mic error: ${event.error}`);
    }
  });

  // ── Core Logic ─────────────────────────────────────────────────────────────

  const addMessage = useCallback((role: 'user' | 'assistant', text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        role,
        text,
        timestamp: new Date(),
      },
    ]);
  }, []);

  const speak = useCallback(
    (text: string): Promise<void> => {
      return new Promise((resolve) => {
        setState('speaking');
        Speech.speak(text, {
          language: 'en-US',
          rate: 1.05,
          pitch: 1.0,
          onDone: () => {
            setState('idle');
            resolve();
          },
          onError: () => {
            setState('idle');
            resolve();
          },
          onStopped: () => {
            setState('idle');
            resolve();
          },
        });
      });
    },
    [],
  );

  const handleUserSpeech = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      setState('processing');
      addMessage('user', text);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      try {
        const response = await aiService.respond(text);
        addMessage('assistant', response);
        await speak(response);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Something went wrong.';
        setError(msg);
        const errorSpeech = "Sorry, I ran into a problem. Please try again.";
        addMessage('assistant', errorSpeech);
        await speak(errorSpeech);
      }
    },
    [addMessage, speak],
  );

  // ── Public Controls ────────────────────────────────────────────────────────

  const startListening = useCallback(() => {
    if (!hasPermission) {
      setError("Microphone permission is required. Please grant it in your device settings.");
      return;
    }
    if (state !== 'idle') return;

    // Stop any current speech so Aria doesn't talk over herself.
    Speech.stop();
    setError(null);

    ExpoSpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: true,
      continuous: false, // Single utterance — user speaks, then stops.
      requiresOnDeviceRecognition: false,
    });

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [hasPermission, state]);

  const stopListening = useCallback(() => {
    if (state !== 'listening') return;
    ExpoSpeechRecognitionModule.stop();
  }, [state]);

  const clearHistory = useCallback(() => {
    aiService.clearHistory();
    setMessages([]);
    setError(null);
    setState('idle');
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  return {
    state,
    messages,
    error,
    hasPermission,
    startListening,
    stopListening,
    clearHistory,
    dismissError,
  };
}
