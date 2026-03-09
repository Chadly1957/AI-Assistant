import { EventEmitter, requireNativeModule } from 'expo-modules-core';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface NotificationItem {
  id: string;
  app: string;
  title: string;
  text: string;
  /** Unix timestamp in milliseconds. */
  time: number;
}

// ─── Native module binding ─────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const NativeModule = requireNativeModule<any>('NotificationListener');
const emitter = new EventEmitter(NativeModule);

// ─── Public API ────────────────────────────────────────────────────────────────

/** Returns all stored notifications, newest first. */
export function getNotifications(): NotificationItem[] {
  return NativeModule.getNotifications() as NotificationItem[];
}

/** Clears all stored notifications. */
export function clearNotifications(): void {
  NativeModule.clearNotifications();
}

/**
 * Returns true if the user has granted Notification Access to Aria in Settings.
 * Without this, the listener service won't receive any notifications.
 */
export function isPermissionGranted(): boolean {
  return NativeModule.isPermissionGranted() as boolean;
}

/**
 * Opens the system "Notification access" settings screen so the user can
 * grant permission to Aria.
 */
export function openNotificationSettings(): void {
  NativeModule.openNotificationSettings();
}

/**
 * Subscribe to new notifications as they arrive in real-time.
 * Returns a subscription object with a `.remove()` method.
 */
export function addNotificationListener(
  callback: (notification: NotificationItem) => void,
) {
  return emitter.addListener('onNotificationPosted', callback);
}

/**
 * Subscribe to notification removal events.
 */
export function addNotificationRemovedListener(
  callback: (data: { id: string }) => void,
) {
  return emitter.addListener('onNotificationRemoved', callback);
}
