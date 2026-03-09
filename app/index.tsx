import { useEffect } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { VoiceOrb } from '../src/components/VoiceOrb';
import { MessageList } from '../src/components/MessageList';
import { useVoiceAssistant } from '../src/hooks/useVoiceAssistant';

// ─── State Labels ──────────────────────────────────────────────────────────────

const STATE_LABELS: Record<string, string> = {
  idle: 'Tap to speak',
  listening: 'Listening...',
  processing: 'Thinking...',
  speaking: 'Speaking...',
};

const STATE_COLORS: Record<string, string> = {
  idle: '#555',
  listening: '#ef4444',
  processing: '#f59e0b',
  speaking: '#22c55e',
};

// ─── Main Screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const {
    state,
    messages,
    error,
    hasPermission,
    startListening,
    stopListening,
    clearHistory,
    dismissError,
  } = useVoiceAssistant();

  // Greet on first load.
  useEffect(() => {
    const greet = setTimeout(() => {
      Speech.speak(
        "Hey! I'm Aria, your AI assistant. Tap the orb to talk to me.",
        { language: 'en-US', rate: 1.05 },
      );
    }, 800);
    return () => clearTimeout(greet);
  }, []);

  // Show permission error as a one-time alert.
  useEffect(() => {
    if (error) {
      Alert.alert('Aria', error, [{ text: 'OK', onPress: dismissError }]);
    }
  }, [error, dismissError]);

  // ── Orb Tap Handler ────────────────────────────────────────────────────────

  const handleOrbPress = () => {
    if (state === 'listening') {
      stopListening();
    } else if (state === 'speaking') {
      Speech.stop();
    } else if (state === 'idle') {
      startListening();
    }
    // Ignore taps while processing.
  };

  const stateColor = STATE_COLORS[state] ?? '#555';
  const stateLabel = STATE_LABELS[state] ?? state;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.appName}>Aria</Text>
        <Pressable onPress={clearHistory} style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Clear</Text>
        </Pressable>
      </View>

      {/* ── Conversation ───────────────────────────────────────────────────── */}
      <View style={styles.conversationArea}>
        <MessageList messages={messages} />
      </View>

      {/* ── Permission Warning ─────────────────────────────────────────────── */}
      {!hasPermission && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            Microphone permission required. Please grant it in Settings.
          </Text>
        </View>
      )}

      {/* ── Orb Area ───────────────────────────────────────────────────────── */}
      <View style={styles.orbArea}>
        <VoiceOrb state={state} onPress={handleOrbPress} />
        <Text style={[styles.stateLabel, { color: stateColor }]}>{stateLabel}</Text>
        <Text style={styles.hint}>
          {state === 'idle'
            ? 'Try: "What's in the news?" or "Text Sarah I'll be late"'
            : state === 'listening'
            ? 'Tap the orb when you're done speaking'
            : ''}
        </Text>
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1e1e1e',
  },
  appName: {
    color: '#e2e2e2',
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 1.5,
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1e1e1e',
  },
  clearButtonText: {
    color: '#888',
    fontSize: 13,
  },
  conversationArea: {
    flex: 1,
  },
  warningBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#3b1a1a',
    borderRadius: 8,
    padding: 10,
  },
  warningText: {
    color: '#f87171',
    fontSize: 12,
    textAlign: 'center',
  },
  orbArea: {
    alignItems: 'center',
    paddingBottom: 28,
    paddingTop: 20,
    gap: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#1e1e1e',
  },
  stateLabel: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  hint: {
    color: '#444',
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 32,
    minHeight: 16,
  },
});
