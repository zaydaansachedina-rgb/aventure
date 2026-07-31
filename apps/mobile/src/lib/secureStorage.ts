/**
 * Hybrid session storage for Supabase Auth on React Native.
 *
 * expo-secure-store alone cannot hold a Supabase session: it is iOS-Keychain
 * backed with a ~2KB per-item ceiling, and a full session object (access
 * token + refresh token + user metadata) can exceed that. AsyncStorage alone
 * is unencrypted plaintext on disk, which is wrong for a refresh token.
 *
 * The hybrid: AES-encrypt the session value with a random per-install key,
 * store the ciphertext in AsyncStorage (no size ceiling), and keep only the
 * small key itself in SecureStore. A random IV per write is prepended to the
 * ciphertext (CTR mode has no authentication, but the threat model here is
 * at-rest disclosure of the refresh token, not tampering; the key never
 * leaves the Keychain).
 *
 * On web, SecureStore does not exist, so this falls back to plain
 * AsyncStorage (localStorage-backed) to keep `expo start --web` usable. Web
 * is a dev surface for this app, not a shipped target.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import aesjs from "aes-js";
import { Platform } from "react-native";

// SecureStore keys must match /^[A-Za-z0-9._-]+$/.
const ENCRYPTION_KEY_ITEM = "aventure.session-storage-key";

async function getOrCreateKey(): Promise<Uint8Array> {
  const existing = await SecureStore.getItemAsync(ENCRYPTION_KEY_ITEM);
  if (existing) return aesjs.utils.hex.toBytes(existing);
  const key = await Crypto.getRandomBytesAsync(32);
  await SecureStore.setItemAsync(
    ENCRYPTION_KEY_ITEM,
    aesjs.utils.hex.fromBytes(key),
    { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
  );
  return key;
}

async function encrypt(value: string): Promise<string> {
  const [key, iv] = await Promise.all([getOrCreateKey(), Crypto.getRandomBytesAsync(16)]);
  const cipher = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv));
  const encrypted = cipher.encrypt(aesjs.utils.utf8.toBytes(value));
  const packed = new Uint8Array(iv.length + encrypted.length);
  packed.set(iv, 0);
  packed.set(encrypted, iv.length);
  return aesjs.utils.hex.fromBytes(packed);
}

async function decrypt(packed: string): Promise<string | null> {
  try {
    const key = await getOrCreateKey();
    const bytes = aesjs.utils.hex.toBytes(packed);
    const iv = bytes.slice(0, 16);
    const cipher = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv));
    return aesjs.utils.utf8.fromBytes(cipher.decrypt(bytes.slice(16)));
  } catch {
    // Undecryptable (key rotated out, corrupted write): treat as no session
    // rather than throwing into supabase-js's storage read path.
    return null;
  }
}

/**
 * Implements the StorageAdapter interface supabase-js expects (getItem /
 * setItem / removeItem, all possibly async). One adapter instance is shared
 * by the single client in lib/supabase.ts.
 */
export const sessionStorage = {
  getItem: async (key: string): Promise<string | null> => {
    const value = await AsyncStorage.getItem(key);
    if (value === null) return null;
    if (Platform.OS === "web") return value;
    return decrypt(value);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === "web") {
      await AsyncStorage.setItem(key, value);
      return;
    }
    await AsyncStorage.setItem(key, await encrypt(value));
  },
  removeItem: async (key: string): Promise<void> => {
    await AsyncStorage.removeItem(key);
  },
};
