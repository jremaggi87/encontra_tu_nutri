import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { apiRequest } from './api';

// Show alerts and play sound for foreground notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Requests notification permissions and registers the Expo push token with the backend.
 * Should be called after a successful login / session restore.
 */
export async function registerForPushNotificationsAsync(userId) {
  if (Platform.OS === 'web' || !userId) return null;

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return null;

    // Android requires a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'NutriMatch',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#00C896',
      });
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData?.data;

    if (token) {
      // Register token with backend (non-critical — ignore errors)
      try {
        await apiRequest(`/users/${userId}/push-token`, {
          method: 'POST',
          body: JSON.stringify({ pushToken: token }),
        });
      } catch (_) {
        // non-critical
      }
    }

    return token;
  } catch (_) {
    return null;
  }
}

/**
 * Sets up listeners for incoming notifications and tapped notification responses.
 * `navigationRef` must be a React Navigation ref created with `createNavigationContainerRef()`.
 * Returns a cleanup function — call it on unmount.
 */
export function setupNotificationListeners(navigationRef) {
  // Tap on a notification opens the relevant screen
  const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response?.notification?.request?.content?.data;
    if (!data?.screen || !navigationRef?.isReady()) return;
    navigationRef.navigate(data.screen, data.params || {});
  });

  return () => {
    responseSub.remove();
  };
}
