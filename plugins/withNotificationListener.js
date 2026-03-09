/**
 * Expo config plugin — registers the AriaNotificationService in AndroidManifest.xml.
 *
 * The service extends android.service.notification.NotificationListenerService,
 * which lets Android push notifications from other apps into our service.
 * The user must manually grant "Notification access" in:
 *   Settings → Apps → Special app access → Notification access → Aria
 */
const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withNotificationListener(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults;
    const application = manifest.manifest.application?.[0];

    if (!application) return modConfig;

    // Ensure the service array exists.
    if (!application.service) application.service = [];

    const serviceName = 'expo.modules.notificationlistener.AriaNotificationService';

    // Idempotent — only add once.
    const alreadyAdded = application.service.some(
      (s) => s.$?.['android:name'] === serviceName,
    );

    if (!alreadyAdded) {
      application.service.push({
        $: {
          'android:name': serviceName,
          'android:label': '@string/app_name',
          'android:exported': 'false',
          'android:permission': 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE',
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name':
                    'android.service.notification.NotificationListenerService',
                },
              },
            ],
          },
        ],
      });
    }

    return modConfig;
  });
};
