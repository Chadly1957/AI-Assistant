package expo.modules.notificationlistener

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationListenerModule : Module() {

    private var receiver: BroadcastReceiver? = null

    override fun definition() = ModuleDefinition {

        Name("NotificationListener")

        Events("onNotificationPosted", "onNotificationRemoved")

        // ── JS-callable functions ─────────────────────────────────────────

        Function("getNotifications") {
            NotificationStore.getAll()
        }

        Function("clearNotifications") {
            NotificationStore.clear()
        }

        Function("isPermissionGranted") {
            isListenerEnabled()
        }

        // Opens the system "Notification access" settings screen so the user
        // can grant permission for Aria.
        Function("openNotificationSettings") {
            val context = appContext.reactContext ?: return@Function
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            context.startActivity(intent)
        }

        // ── Lifecycle ─────────────────────────────────────────────────────

        OnCreate {
            registerReceiver()
        }

        OnDestroy {
            unregisterReceiver()
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private fun isListenerEnabled(): Boolean {
        val context = appContext.reactContext ?: return false
        val cn = "${context.packageName}/${AriaNotificationService::class.java.name}"
        val flat = Settings.Secure.getString(
            context.contentResolver,
            "enabled_notification_listeners",
        )
        return flat?.contains(cn) == true
    }

    private fun registerReceiver() {
        val context = appContext.reactContext ?: return

        receiver = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context, intent: Intent) {
                when (intent.action) {
                    AriaNotificationService.ACTION_NOTIFICATION_POSTED -> {
                        val payload = mapOf(
                            "id" to (intent.getStringExtra("id") ?: ""),
                            "app" to (intent.getStringExtra("app") ?: ""),
                            "title" to (intent.getStringExtra("title") ?: ""),
                            "text" to (intent.getStringExtra("text") ?: ""),
                            "time" to intent.getLongExtra("time", 0L),
                        )
                        sendEvent("onNotificationPosted", payload)
                    }
                    AriaNotificationService.ACTION_NOTIFICATION_REMOVED -> {
                        sendEvent("onNotificationRemoved", mapOf(
                            "id" to (intent.getStringExtra("id") ?: ""),
                        ))
                    }
                }
            }
        }

        val filter = IntentFilter().apply {
            addAction(AriaNotificationService.ACTION_NOTIFICATION_POSTED)
            addAction(AriaNotificationService.ACTION_NOTIFICATION_REMOVED)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            context.registerReceiver(receiver, filter)
        }
    }

    private fun unregisterReceiver() {
        receiver?.let {
            try {
                appContext.reactContext?.unregisterReceiver(it)
            } catch (_: Exception) { /* already unregistered */ }
        }
        receiver = null
    }
}
