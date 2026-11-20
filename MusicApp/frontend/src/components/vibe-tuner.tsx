import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';

type Result = {
  mood: string;
  energy: string;
  season: string;
  timeOfDay: string;
  aesthetic: string;
};

// To add another slider, add a line here (and its key to ADJUST_KEYS in the backend route)
const SLIDERS = [
  { key: 'energy', label: 'Energy', steps: ['low', 'medium', 'high'] },
  { key: 'mood', label: 'Mood', steps: ['melancholy', 'calm', 'content', 'upbeat', 'euphoric'] },
  { key: 'timeOfDay', label: 'Time of day', steps: ['early morning', 'midday', 'golden hour', 'evening', 'late night'] },
  { key: 'season', label: 'Season', steps: ['spring', 'summer', 'autumn', 'winter'] },
] as const;

const AESTHETICS = ['dreamy', 'cozy', 'retro', 'minimal', 'cinematic', 'gritty', 'neon'];

// Where the slider starts: the step that matches the AI's wording, else the middle
function guessIndex(steps: readonly string[], text: string) {
  const t = (text ?? '').toLowerCase();
  const i = steps.findIndex((s) => t.includes(s));
  return i >= 0 ? i : Math.floor(steps.length / 2);
}

export function VibeTuner({
  result,
  loading,
  onApply,
}: {
  result: Result;
  loading: boolean;
  onApply: (adjust: Record<string, string>) => void;
}) {
  // Only sliders the user actually moved are sent
  const [moved, setMoved] = useState<Record<string, number>>({});
  const [aesthetic, setAesthetic] = useState<string | null>(null);

  const changed = Object.keys(moved).length > 0 || aesthetic !== null;

  const apply = () => {
    const adjust: Record<string, string> = {};
    for (const s of SLIDERS) {
      if (moved[s.key] !== undefined) adjust[s.key] = s.steps[moved[s.key]];
    }
    if (aesthetic) adjust.aesthetic = aesthetic;
    onApply(adjust);
  };

  const reset = () => {
    setMoved({});
    setAesthetic(null);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Adjust your vibe</Text>
      <Text style={styles.sub}>Move a slider, then remix for a new playlist.</Text>

      {SLIDERS.map((s) => {
        const start = guessIndex(s.steps, (result as any)[s.key]);
        const idx = moved[s.key] ?? start;
        const shown = moved[s.key] !== undefined ? s.steps[idx] : (result as any)[s.key] || s.steps[idx];

        return (
          <View key={s.key} style={styles.sliderBlock}>
            <View style={styles.row}>
              <Text style={styles.label}>{s.label}</Text>
              <Text style={[styles.value, moved[s.key] !== undefined && styles.valueChanged]} numberOfLines={1}>
                {shown}
              </Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={s.steps.length - 1}
              step={1}
              value={idx}
              onValueChange={(v) => setMoved((m) => ({ ...m, [s.key]: Math.round(v) }))}
              minimumTrackTintColor="#9267DC"
              maximumTrackTintColor="#E2D8FF"
              thumbTintColor="#9267DC"
              disabled={loading}
            />
            <View style={styles.row}>
              <Text style={styles.end}>{s.steps[0]}</Text>
              <Text style={styles.end}>{s.steps[s.steps.length - 1]}</Text>
            </View>
          </View>
        );
      })}

      <Text style={[styles.label, { marginTop: 14 }]}>Aesthetic</Text>
      <View style={styles.chips}>
        {AESTHETICS.map((a) => {
          const on = aesthetic === a;
          return (
            <Pressable
              key={a}
              onPress={() => setAesthetic(on ? null : a)}
              disabled={loading}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{a}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Pressable onPress={reset} disabled={!changed || loading} style={{ opacity: changed ? 1 : 0.4 }}>
          <Text style={styles.reset}>Reset</Text>
        </Pressable>
        <Pressable
          onPress={apply}
          disabled={!changed || loading}
          style={[styles.remix, (!changed || loading) && { opacity: 0.5 }]}
        >
          <Text style={styles.remixText}>Remix playlist ➜</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { 
    marginTop: 20, 
    paddingTop: 17, 
    borderTopWidth: 1, 
    borderTopColor: '#EEE8FF' 
  },
  title: { 
    fontFamily: 'Intel One Mono',
    color: '#9267DC', 
    fontSize: 17, 
    fontWeight: '800' 
  },
  sub: { 
    fontFamily: 'Intel One Mono',
    color: '#81788F', 
    fontSize: 13, 
    marginTop: 4, 
    marginBottom: 6 
  },
  sliderBlock: { 
    marginTop: 10 
  },
  row: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  label: { 
    fontFamily: 'IntelOneMonoBold', 
    color: '#A084E8', 
    fontSize: 14, 
    fontWeight: '700' 
  },
  value: { 
    fontFamily: 'IntelOneMono', 
    color: '#A98AF1', 
    fontSize: 13, 
    flexShrink: 1, 
    marginLeft: 12 
  },
  valueChanged: { 
    fontFamily: 'Intel One Mono',
    color: '#9267DC', 
    fontWeight: '700' 
  },
  slider: { 
    width: '100%', 
    height: 36 
  },
  end: { 
    color: '#A79FB8', 
    fontSize: 11 
  },
  chips: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 8, 
    marginTop: 8 
  },
  chip: { 
    paddingVertical: 7, 
    paddingHorizontal: 12, 
    borderRadius: 16, 
    backgroundColor: '#F2EEFF', 
    borderWidth: 1, 
    borderColor: '#E2D8FF' 
  },
  chipOn: { 
    backgroundColor: '#9267DC', 
    borderColor: '#9267DC' 
  },
  chipText: { 
    fontFamily: 'Intel One Mono',
    color: '#9267DC',
    fontSize: 13, 
  },
  chipTextOn: {
    fontFamily: 'Intel One Mono', 
    color: '#FFFFFF', 
    fontWeight: '700' 
  },
  actions: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginTop: 18 
  },
  reset: { 
    fontFamily: 'Intel One Mono',
    color: '#9267DC', 
    fontSize: 14, 
    textDecorationLine: 'underline' },
  remix: { 
    height: 40, 
    paddingHorizontal: 16, 
    borderRadius: 10, 
    backgroundColor: '#A98AF1', 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  remixText: { 
    fontFamily: 'Intel One Mono',
    color: '#FFFFFF', 
    fontSize: 14, 
    fontWeight: '700' 
  },
});