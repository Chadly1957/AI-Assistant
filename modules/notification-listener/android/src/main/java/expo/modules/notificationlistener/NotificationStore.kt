package expo.modules.notificationlistener

/**
 * In-memory ring-buffer of recent notifications.
 * Shared between the service (writer) and the Expo module bridge (reader).
 */
object NotificationStore {

    data class NotificationItem(
        val id: String,
        val app: String,
        val title: String,
        val text: String,
        val time: Long,
    ) {
        fun toMap(): Map<String, Any> = mapOf(
            "id" to id,
            "app" to app,
            "title" to title,
            "text" to text,
            "time" to time,
        )
    }

    private const val MAX_SIZE = 50
    private val items = mutableListOf<NotificationItem>()

    @Synchronized
    fun add(item: NotificationItem) {
        // Prevent duplicates — same app + title + text within 5 seconds.
        val recent = System.currentTimeMillis() - 5_000
        val isDupe = items.any {
            it.app == item.app && it.title == item.title &&
                    it.text == item.text && it.time > recent
        }
        if (isDupe) return

        items.add(0, item)
        if (items.size > MAX_SIZE) items.removeAt(items.size - 1)
    }

    @Synchronized
    fun remove(id: String) {
        items.removeAll { it.id == id }
    }

    @Synchronized
    fun getAll(): List<Map<String, Any>> = items.map { it.toMap() }

    @Synchronized
    fun clear() = items.clear()
}
