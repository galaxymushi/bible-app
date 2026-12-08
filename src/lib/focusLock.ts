import { registerPlugin } from "@capacitor/core";
import { Capacitor } from "@capacitor/core";

interface FocusLockPlugin {
  setEnabled(options: { enabled: boolean }): Promise<void>;
  isEnabled(): Promise<{ enabled: boolean }>;
  openAccessibilitySettings(): Promise<void>;
  consumeUnlockTrigger(): Promise<{ triggered: boolean }>;
}

const FocusLock = registerPlugin<FocusLockPlugin>("FocusLock");

export const focusLockSupported = () => Capacitor.isNativePlatform();

export async function setOsFocusLock(enabled: boolean): Promise<void> {
  if (!focusLockSupported()) return;
  await FocusLock.setEnabled({ enabled });
}

export async function isOsFocusLockEnabled(): Promise<boolean> {
  if (!focusLockSupported()) return false;
  const r = await FocusLock.isEnabled();
  return r.enabled;
}

export async function openAccessibilitySettings(): Promise<void> {
  if (!focusLockSupported()) return;
  await FocusLock.openAccessibilitySettings();
}

export async function consumeUnlockTrigger(): Promise<boolean> {
  if (!focusLockSupported()) return false;
  try {
    const r = await FocusLock.consumeUnlockTrigger();
    return r.triggered;
  } catch {
    return false;
  }
}
