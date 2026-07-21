/**
 * Settings store — profile fields + notification toggles, session-persistent so
 * edits and switch states reflect back when you re-enter a settings screen
 * (sections 6 + 7). In-memory context above the navigator.
 *
 * TODO: persist to AsyncStorage / the user's profile row so it survives restart.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type Profile = { name: string; age: string; city: string };

export type NotificationPrefs = {
  questUpdates: boolean;
  crewChat: boolean;
  paymentReminders: boolean;
  marketing: boolean;
};

type SettingsValue = {
  profile: Profile;
  setProfile: (p: Profile) => void;
  notifications: NotificationPrefs;
  toggleNotification: (key: keyof NotificationPrefs) => void;
};

const DEFAULT_PROFILE: Profile = { name: 'Zaydaan', age: '22', city: 'Toronto' };
const DEFAULT_NOTIFS: NotificationPrefs = {
  questUpdates: true,
  crewChat: true,
  paymentReminders: true,
  marketing: false,
};

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [notifications, setNotifications] = useState<NotificationPrefs>(DEFAULT_NOTIFS);

  const toggleNotification = useCallback((key: keyof NotificationPrefs) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const value = useMemo(
    () => ({ profile, setProfile, notifications, toggleNotification }),
    [profile, notifications, toggleNotification],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
