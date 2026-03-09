package expo.modules.notificationlistener

import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Android NotificationListenerService — receives callbacks whenever a
 * notification is posted or removed system-wide (requires the user to grant
 * "Notification access" in device Settings).
 *
 * When a notification arrives it:
 *  1. Stores it in NotificationStore (in-memory).
 *  2. Broadcasts a local intent so NotificationListenerModule can forward
 *     the event to JavaScript.
 */
class AriaNotificationService : NotificationListenerService() {

    companion object {
        const val ACTION_NOTIFICATION_POSTED = "expo.modules.notificationlistener.POSTED"
        const val ACTION_NOTIFICATION_REMOVED = "expo.modules.notificationlistener.REMOVED"

        // Apps we never want to surface to Aria (system noise).
        private val BLOCKED_PACKAGES = setOf(
            "android",
            "com.android.systemui",
            "com.android.settings",
        )
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName in BLOCKED_PACKAGES) return
        // Ignore ongoing (persistent) notifications like music players.
        if (sbn.isOngoing) return

        val extras: Bundle = sbn.notification?.extras ?: return
        val title = extras.getCharSequence("android.title")?.toString().orEmpty()
        val text = extras.getCharSequence("android.text")?.toString().orEmpty()

        if (title.isBlank() && text.isBlank()) return

        val appName = try {
            packageManager
                .getApplicationLabel(
                    packageManager.getApplicationInfo(sbn.packageName, PackageManager.GET_META_DATA)
                )
                .toString()
        } catch (_: Exception) {
            sbn.packageName
        }

        val item = NotificationStore.NotificationItem(
            id = sbn.key,
            app = appName,
            title = title,
            text = text,
            time = sbn.postTime,
        )
        NotificationStore.add(item)

        // Broadcast to the module so it can emit a JS event.
        sendBroadcast(
            Intent(ACTION_NOTIFICATION_POSTED).apply {
                `package` = packageName
                putExtra("id", item.id)
                putExtra("app", item.app)
                putExtra("title", item.title)
                putExtra("text", item.text)
                putExtra("time", item.time)
            }
        )
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        NotificationStore.remove(sbn.key)
        sendBroadcast(
            Intent(ACTION_NOTIFICATION_REMOVED).apply {
                `package` = packageName
                putExtra("id", sbn.key)
            }
        )
    }
}
