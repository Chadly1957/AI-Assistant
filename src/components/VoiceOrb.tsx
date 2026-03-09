import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import type { AssistantState } from '../hooks/useVoiceAssistant';

// ─── Color Map ─────────────────────────────────────────────────────────────────

const STATE_COLORS: Record<AssistantState, { core: string; glow: string }> = {
  idle: { core: '#2a2a2a', glow: '#3a3a3a' },
  listening: { core: '#b91c1c', glow: '#ef444450' },
  processing: { core: '#d97706', glow: '#f59e0b40' },
  speaking: { core: '#15803d', glow: '#22c55e40' },
};

// ─── Props ─────────────────────────────────────────────────────────────────────

interface VoiceOrbProps {
  state: AssistantState;
  onPress: () => void;
  onLongPress?: () => void;
  size?: number;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export function VoiceOrb({ state, onPress, onLongPress, size = 130 }: VoiceOrbProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const colors = STATE_COLORS[state];

  // ── Pulse animation ───────────────────────────────────────────────────────

  useEffect(() => {
    let animation: Animated.CompositeAnimation;

    if (state === 'listening') {
      // Fast pulse when listening
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.18, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 500, useNativeDriver: true }),
        ]),
      );
      animation.start();

      // Glow halo fade in
      Animated.timing(glowAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    } else if (state === 'speaking') {
      // Gentle wave when speaking
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.95, duration: 700, useNativeDriver: true }),
        ]),
      );
      animation.start();
      Animated.timing(glowAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    } else if (state === 'processing') {
      // Quick repeated "breathe"
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.1, duration: 400, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.9, duration: 400, useNativeDriver: true }),
        ]),
      );
      animation.start();
      Animated.timing(glowAnim, { toValue: 0.6, duration: 300, useNativeDriver: true }).start();
    } else {
      // Idle: slow ambient pulse
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.04, duration: 2000, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 2000, useNativeDriver: true }),
        ]),
      );
      animation.start();
      Animated.timing(glowAnim, { toValue: 0, duration: 500, useNativeDriver: true }).start();
    }

    return () => animation.stop();
  }, [state, glowAnim, pulseAnim]);

  // ── Press feedback ─────────────────────────────────────────────────────────

  const onPressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.93, useNativeDriver: true, speed: 50 }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 50 }).start();
  };

  const glowSize = size + 44;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessible
      accessibilityRole="button"
      accessibilityLabel={
        state === 'listening'
          ? 'Tap to stop listening'
          : state === 'processing'
          ? 'Aria is thinking'
          : state === 'speaking'
          ? 'Aria is speaking — tap to stop'
          : 'Tap to speak to Aria'
      }
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        {/* Glow halo */}
        <Animated.View
          style={[
            styles.glow,
            {
              width: glowSize,
              height: glowSize,
              borderRadius: glowSize / 2,
              backgroundColor: colors.glow,
              opacity: glowAnim,
              top: -(glowSize - size) / 2,
              left: -(glowSize - size) / 2,
            },
          ]}
        />

        {/* Core orb */}
        <Animated.View
          style={[
            styles.orb,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.core,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          {/* Inner highlight ring */}
          <View
            style={[
              styles.innerRing,
              {
                width: size * 0.7,
                height: size * 0.7,
                borderRadius: (size * 0.7) / 2,
                borderColor: `${colors.glow.slice(0, 7)}60`,
              },
            ]}
          />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
  },
  orb: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  innerRing: {
    borderWidth: 1,
  },
});
