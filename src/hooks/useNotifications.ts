import { useEffect, useCallback } from 'react';
import notifee, { AndroidImportance } from '@notifee/react-native';

export function useNotifications() {
  useEffect(() => {
    notifee.requestPermission().then(() => {
      notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        importance: AndroidImportance.HIGH,
      });
    });
  }, []);

  const sendNotification = useCallback(async (title: string, body: string) => {
    await notifee.displayNotification({
      title,
      body,
      android: {
        channelId: 'default',
      },
    });
  }, []);

  return { sendNotification };
} 