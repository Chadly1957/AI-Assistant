import { useCallback, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { aiService, type ConversationMessage } from '../services/AIService';
import { wakeWordService } from '../services/WakeWordService';
import { subscribeToNotifications } from '../services/NotificationService';
import { requestContactsPermission } from '../services/ContactsService';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AssistantState = 'idle' | 'listening' | 'processing' | 'speaking';

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useVoiceAssistant() {
  const [state, setState] = useState<AssistantState>('idle');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Tracks whether wake word was active before we suspended it for STT.
  const wakeWordWasRunning = useRef(false);

  // ── Permissions & startup ──────────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      // Request microphone / STT permission.
      const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      setHasPermission(result.granted);

      // Request contacts permission silently (will re-prompt when needed).
      await requestContactsPermission();
    })();
  }, []);

  // ── Notification badge ─────────────────────────────────────────────────────

  useEffect(() => {
    const unsub = subscribeToNotifications(() => {
      setUnreadCount((n) => n + 1);
    });
    return unsub;
  }, []);

  const clearUnreadCount = useCallback(() => setUnreadCount(0), []);

  // ── Wake word ──────────────────────────────────────────────────────────────

  const startWakeWord = useCallback(async () => {
    await wakeWordService.start(
      () => {
        // Wake word fired → start STT exactly as if the user tapped the orb.
        void handleWakeWordDetected();
      },
      (errMsg) => {
        // Non-fatal: wake word unavailable, fall back to tap-only.
        setWakeWordEnabled(false);
        console.warn('[WakeWord]', errMsg);
      },
    );
    setWakeWordEnabled(wakeWordService.isRunning);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stopWakeWord = useCallback(async () => {
    await wakeWordService.stop();
    setWakeWordEnabled(false);
  }, []);

  // Start wake word once the mic permission is granted.
  useEffect(() => {
    if (hasPermission) {
      void startWakeWord();
    }
    return () => {
      void wakeWordService.destroy();
    };
  }, [hasPermission, startWakeWord]);

  // ── STT Event Handlers ─────────────────────────────────────────────────────

  useSpeechRecognitionEvent('start', () => {
    setState('listening');
  });

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript ?? '';
    if (event.isFinal && transcript.trim()) {
      void handleUserSpeech(transcript);
    }
  });

  useSpeechRecognitionEvent('end', () => {
    // Reset to idle only if we're still in listening state (not processing).
    setState((prev) => (prev === 'listening' ? 'idle' : prev));
  });

  useSpeechRecognitionEvent('error', (event) => {
    setState('idle');
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      setError(`Mic error: ${event.error}`);
    }
    // Restart wake word after a failed STT session.
    void resumeWakeWord();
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

  const speak = useCallback((text: string): Promise<void> => {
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
  }, []);

  /**
   * Resume wake word detection after STT + TTS have finished.
   * Only restores if wake word was previously active.
   */
  const resumeWakeWord = useCallback(async () => {
    if (!wakeWordWasRunning.current) return;
    wakeWordWasRunning.current = false;
    await startWakeWord();
  }, [startWakeWord]);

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
      } finally {
        // After the full turn, restart wake word.
        await resumeWakeWord();
      }
    },
    [addMessage, speak, resumeWakeWord],
  );

  const handleWakeWordDetected = useCallback(async () => {
    if (state !== 'idle') return;

    // Suspend wake word so it doesn't fire while we're recording.
    wakeWordWasRunning.current = true;
    await stopWakeWord();

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Brief pause so the user hears the haptic before speaking.
    await new Promise((r) => setTimeout(r, 150));

    beginListening();
  }, [state, stopWakeWord]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Low-level STT start ────────────────────────────────────────────────────

  const beginListening = useCallback(() => {
    setError(null);
    Speech.stop(); // Stop any in-progress TTS.
    ExpoSpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: true,
      continuous: false,
      requiresOnDeviceRecognition: false,
    });
  }, []);

  // ── Public Controls ────────────────────────────────────────────────────────

  const startListening = useCallback(() => {
    if (!hasPermission) {
      setError("Microphone permission is required. Please grant it in your device settings.");
      return;
    }
    if (state !== 'idle') {
      // Tapping while speaking → stop TTS and go straight to listening.
      if (state === 'speaking') {
        Speech.stop();
        // The onStopped callback will set state to idle, then the user taps again.
      }
      return;
    }

    // If wake word was running, suspend it while we record manually.
    if (wakeWordService.isRunning) {
      wakeWordWasRunning.current = true;
      void stopWakeWord().then(beginListening);
    } else {
      beginListening();
    }
  }, [hasPermission, state, stopWakeWord, beginListening]);

  const stopListening = useCallback(() => {
    if (state !== 'listening') return;
    ExpoSpeechRecognitionModule.stop();
  }, [state]);

  const clearHistory = useCallback(() => {
    aiService.clearHistory();
    setMessages([]);
    setError(null);
    setState('idle');
    setUnreadCount(0);
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  return {
    state,
    messages,
    error,
    hasPermission,
    wakeWordEnabled,
    unreadCount,
    clearUnreadCount,
    startListening,
    stopListening,
    clearHistory,
    dismissError,
  };
}
