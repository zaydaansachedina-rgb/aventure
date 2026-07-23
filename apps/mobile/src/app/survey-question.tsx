import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Txt } from '@/components/ui';
import { Fonts, lightPalette, radius, Spacing } from '@/constants/theme';

/**
 * FLAG — optional native dependency.
 * `expo-haptics` is NOT in package.json yet and we must not run npm install here.
 * It's loaded lazily so the survey type-checks and runs without it; once a teammate
 * runs `npx expo install expo-haptics`, the selection tap fires automatically.
 */
type HapticsModule = { selectionAsync?: () => Promise<void> | void };
let Haptics: HapticsModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Haptics = require('expo-haptics') as HapticsModule;
} catch {
  Haptics = null;
}
function tapHaptic() {
  try {
    void Haptics?.selectionAsync?.();
  } catch {
    /* no-op when expo-haptics isn't installed */
  }
}

/* --------------------------------------------------------------- Data model */

/**
 * One survey question. Drive the whole flow from this shape so the
 * `QuestionCard` template stays reusable for any future question set.
 */
export type SurveyQuestion = {
  id: string;
  /** Large Fraunces prompt, one per screen. */
  prompt: string;
  /** Big tappable answer cards (not radio rows). */
  options: string[];
  /** "Tell me more" copy — why Aventure asks this. */
  why: string;
};

/** 10 placeholder questions. Copy is intentionally light — swap freely. */
const QUESTIONS: SurveyQuestion[] = [
  {
    id: 'evening',
    prompt: 'How do you like to spend a free evening?',
    options: ['Out with people', 'Somewhere new', 'A cosy night in', 'Depends on the mood'],
    why: 'This tells us whether your quests should lean social and high-energy or calm and intimate.',
  },
  {
    id: 'energy',
    prompt: 'When the plan changes last minute, you…',
    options: ['Love the chaos', 'Roll with it', 'Need a heads up', 'Quietly panic'],
    why: 'Some quests have surprise stops. We use this to pace how much we reveal up front.',
  },
  {
    id: 'food',
    prompt: 'Pick your kind of night out.',
    options: ['Street food crawl', 'A proper sit-down', 'Cocktails & small plates', 'Whatever’s open late'],
    why: 'Food sets the tone for most quests. This helps us match the budget and the venues.',
  },
  {
    id: 'crowd',
    prompt: 'Your ideal crowd size is…',
    options: ['Just a couple of us', 'A small crew', 'The more the merrier', 'No preference'],
    why: 'We size activities to your comfort zone so no one feels lost in the group.',
  },
  {
    id: 'budget',
    prompt: 'Money-wise, you usually…',
    options: ['Keep it cheap', 'Spend on the right thing', 'Treat the crew', 'Split it evenly'],
    why: 'Budget is private and per-person. This is just a starting read, never a commitment.',
  },
  {
    id: 'pace',
    prompt: 'A great night feels…',
    options: ['Packed with stops', 'One unforgettable thing', 'Slow and wandering', 'Totally unplanned'],
    why: 'This shapes how many stops your quests have and how tightly we schedule them.',
  },
  {
    id: 'newthings',
    prompt: 'Trying something you’ve never done?',
    options: ['Sign me up', 'If the crew’s in', 'Only if it’s chill', 'I like my favourites'],
    why: 'Aventure loves a curveball. This decides how adventurous we get with suggestions.',
  },
  {
    id: 'music',
    prompt: 'The soundtrack to your night is…',
    options: ['Loud and live', 'Background hum', 'Something to dance to', 'Quiet enough to talk'],
    why: 'Atmosphere matters. We use this to pick venues that sound like your kind of night.',
  },
  {
    id: 'time',
    prompt: 'You’re usually the one who…',
    options: ['Shows up early', 'Arrives right on time', 'Rolls in fashionably late', 'Forgets there was a plan'],
    why: 'This helps the waiting-room timing feel fair for how your crew actually moves.',
  },
  {
    id: 'memory',
    prompt: 'The best part of any outing is…',
    options: ['The people', 'The story to tell', 'The food and drinks', 'Getting out of your head'],
    why: 'Last one. This tunes what your quests optimise for once everything else is set.',
  },
];

/**
 * Subtle warm "background drift" — one tone per question, all inside Golden Hour
 * (warm linen → soft apricot). Never dark, never cold. Index-matched to QUESTIONS.
 */
const WARM_BGS = [
  lightPalette.background,
  '#FBF3E8',
  '#FAF0E2',
  '#FBEFDD',
  '#FAEBD8',
  '#FBEAD4',
  '#F9E8D3',
  '#FBE8D0',
  '#FAE5CD',
  '#FBE6CC',
];

const TOTAL = QUESTIONS.length;

/* ------------------------------------------------------------ Tell-me-more sheet */

function WhySheet({
  visible,
  text,
  onClose,
}: {
  visible: boolean;
  text: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, anim]);

  function close() {
    Animated.timing(anim, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => onClose());
  }

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [340, 0] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <Animated.View
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + Spacing.section, transform: [{ translateY }] },
        ]}>
        <View style={styles.sheetGrip} />
        <View style={styles.sheetHeaderRow}>
          <View style={styles.sheetIcon}>
            <Feather name="help-circle" size={18} color={lightPalette.textMuted} />
          </View>
          <Txt variant="section">Why we’re asking</Txt>
        </View>
        <Txt variant="body" color={lightPalette.textMuted} style={{ marginTop: 12 }}>
          {text}
        </Txt>
        <Button label="Got it" variant="secondary" onPress={close} style={{ marginTop: 22 }} />
      </Animated.View>
    </Modal>
  );
}

/* ---------------------------------------------------------- Question template */

/**
 * Reusable single-question template. Presentational only — the parent owns the
 * index, selection and transition state. Reuse this anywhere you need the
 * one-question-per-screen pattern.
 *
 * Props:
 *  - question: SurveyQuestion            the prompt + options + why copy
 *  - selected: number | null             index of the chosen option (highlights it)
 *  - fade: Animated.Value (0→1)          drives the per-question cross-fade/slide
 *  - onSelect: (optionIndex) => void     fired on tap (parent does haptics + advance)
 *  - onTellMore: () => void              opens the "why we're asking" sheet
 */
function QuestionCard({
  question,
  selected,
  fade,
  onSelect,
  onTellMore,
}: {
  question: SurveyQuestion;
  selected: number | null;
  fade: Animated.Value;
  onSelect: (optionIndex: number) => void;
  onTellMore: () => void;
}) {
  const translateY = fade.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  return (
    <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateY }] }}>
      <Txt style={styles.prompt}>{question.prompt}</Txt>

      <Pressable onPress={onTellMore} hitSlop={10} style={styles.tellMore}>
        <Feather name="help-circle" size={15} color={lightPalette.textMuted} />
        <Txt variant="secondary" color={lightPalette.textMuted} style={styles.tellMoreLabel}>
          Tell me more
        </Txt>
      </Pressable>

      <View style={{ marginTop: Spacing.section }}>
        {question.options.map((opt, i) => {
          const isSelected = selected === i;
          return (
            <Pressable
              key={`${question.id}-${i}`}
              onPress={() => onSelect(i)}
              disabled={selected !== null}
              style={({ pressed }) => [
                styles.option,
                isSelected && styles.optionSelected,
                pressed && !isSelected && styles.optionPressed,
              ]}>
              <Txt
                variant="crew"
                color={lightPalette.textPrimary}
                style={{ flex: 1, fontFamily: isSelected ? Fonts.bodyBold : Fonts.bodyMedium }}>
                {opt}
              </Txt>
              {isSelected && <Feather name="check" size={20} color={lightPalette.primary} />}
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

/* --------------------------------------------------------------- The screen */

export default function Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [trackW, setTrackW] = useState(0);

  const fade = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(1 / TOTAL)).current;
  const bgDrift = useRef(new Animated.Value(0)).current;

  // Progress bar + warm background drift follow the current question.
  useEffect(() => {
    Animated.timing(progress, {
      toValue: (index + 1) / TOTAL,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    Animated.timing(bgDrift, {
      toValue: index,
      duration: 650,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [index, progress, bgDrift]);

  function handleSelect(optionIndex: number) {
    if (selected !== null) return; // lock during the advance transition
    tapHaptic();
    setSelected(optionIndex);

    // Let the highlight register, then auto-advance (no Next button).
    setTimeout(() => {
      if (index + 1 >= TOTAL) {
        router.replace('/survey-complete');
        return;
      }
      Animated.timing(fade, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setIndex((i) => i + 1);
        setSelected(null);
        fade.setValue(0);
        Animated.timing(fade, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
    }, 240);
  }

  const bgColor = bgDrift.interpolate({
    inputRange: WARM_BGS.map((_, i) => i),
    outputRange: WARM_BGS,
  });
  const fillWidth = progress.interpolate({ inputRange: [0, 1], outputRange: [0, trackW] });
  const question = QUESTIONS[index];

  return (
    <Animated.View style={[styles.root, { backgroundColor: bgColor, paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      {/* Thin progress bar + count */}
      <View style={styles.progressZone}>
        <View
          style={styles.track}
          onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
          <Animated.View style={[styles.fill, { width: fillWidth }]} />
        </View>
        <Txt variant="caption" color={lightPalette.textMuted} style={styles.count}>
          {index + 1} / {TOTAL}
        </Txt>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, padding: Spacing.section, paddingTop: Spacing.four }}>
        <QuestionCard
          question={question}
          selected={selected}
          fade={fade}
          onSelect={handleSelect}
          onTellMore={() => setWhyOpen(true)}
        />
      </ScrollView>

      <WhySheet visible={whyOpen} text={question.why} onClose={() => setWhyOpen(false)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  progressZone: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.section,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: lightPalette.border,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: lightPalette.primary,
  },
  count: { marginLeft: 12, minWidth: 38, textAlign: 'right' },
  prompt: {
    fontFamily: Fonts.displayBold,
    fontSize: 30,
    lineHeight: 38,
    color: lightPalette.textPrimary,
  },
  tellMore: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    alignSelf: 'flex-start',
  },
  tellMoreLabel: { marginLeft: 6, fontFamily: Fonts.bodyMedium },
  option: {
    backgroundColor: lightPalette.surface,
    borderWidth: 1,
    borderColor: lightPalette.border,
    borderRadius: radius.card,
    paddingVertical: 20,
    paddingHorizontal: 18,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionPressed: {
    backgroundColor: 'rgba(232,85,127,0.10)',
    borderColor: lightPalette.primary,
  },
  optionSelected: {
    backgroundColor: 'rgba(232,85,127,0.10)', // faint accent tint — textPrimary text stays AA-safe
    borderColor: lightPalette.primary,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(42, 37, 33, 0.45)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: lightPalette.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.section,
    paddingTop: Spacing.three,
  },
  sheetGrip: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: lightPalette.border,
    marginBottom: Spacing.section,
  },
  sheetHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  sheetIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: lightPalette.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
});
