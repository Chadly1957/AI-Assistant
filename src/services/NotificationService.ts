import {
  getNotifications,
  clearNotifications,
  isPermissionGranted,
  openNotificationSettings,
  addNotificationListener,
  type NotificationItem,
} from '../../modules/notification-listener/src';

export type { NotificationItem };

// Re-export access helpers so the rest of the app only imports from here.
export { isPermissionGranted, openNotificationSettings, clearNotifications };

/**
 * Returns recent notifications as a natural spoken summary string
 * for Aria to read aloud.
 *
 * @param maxItems  Maximum number of notifications to include (default 10).
 */
export function getSpeakableNotifications(maxItems = 10): string {
  if (!isPermissionGranted()) {
    return (
      "I don't have permission to read your notifications yet. " +
      "I'll open the settings so you can grant it."
    );
  }

  const items = getNotifications().slice(0, maxItems);

  if (items.length === 0) {
    return "You have no new notifications right now.";
  }

  // Group by app so "3 messages from WhatsApp" sounds natural.
  const byApp = new Map<string, NotificationItem[]>();
  for (const item of items) {
    const existing = byApp.get(item.app) ?? [];
    byApp.set(item.app, [...existing, item]);
  }

  const parts: string[] = [];
  byApp.forEach((notifications, appName) => {
    if (notifications.length === 1) {
      const n = notifications[0];
      const titlePart = n.title ? `"${n.title}"` : '';
      const textPart = n.text ? `says "${n.text}"` : '';
      const detail = [titlePart, textPart].filter(Boolean).join(' ');
      parts.push(detail ? `${appName}: ${detail}` : `${appName} has a notification`);
    } else {
      parts.push(`${appName} has ${notifications.length} notifications`);
    }
  });

  const total = items.length;
  const intro =
    total === 1
      ? "You have 1 new notification."
      : `You have ${total} new notifications.`;

  return `${intro} ${parts.join('. ')}.`;
}

/**
 * Subscribe to real-time notification events so the app can show a badge.
 * Returns unsubscribe function.
 */
export function subscribeToNotifications(
  callback: (item: NotificationItem) => void,
): () => void {
  const sub = addNotificationListener(callback);
  return () => sub.remove();
}
