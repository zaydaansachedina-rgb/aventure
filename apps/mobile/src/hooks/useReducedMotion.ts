/**
 * useReducedMotion — tracks the OS "Reduce Motion" accessibility setting so added
 * animations can fall back to instant state changes. Reads the initial value and
 * subscribes to changes. Used by the polish pass (section 9) to gate slides and
 * cross-fades.
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (mounted) setReduced(v);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setReduced(v));
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return reduced;
}
