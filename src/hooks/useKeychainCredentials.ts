import { useCallback, useEffect } from 'react';
import * as Keychain from 'react-native-keychain';
import { Alert } from 'react-native';
import { useNotifications } from './useNotifications';

export function useKeychainCredentials() {
  const { sendNotification } = useNotifications();
  const credentialsExist = useCallback(async () => {
    const creds = await Keychain.getGenericPassword({
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
    });
    return !!creds;
  }, []);

useEffect(()=> {
  Keychain.resetGenericPassword()
},[])

  const saveCredentials = useCallback(
    async (login: string, password: string) => {
      await Keychain.setGenericPassword(login, password, {
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
        storage: Keychain.STORAGE_TYPE.RSA,
        authenticationPrompt: {
          title: 'Authenticate to set credentials',
        },
      });
      sendNotification(
        'Credentials Saved',
        'Your credentials have been saved securely.',
      );
    },
    [sendNotification],
  );

  const getCredentials = useCallback(async () => {
    return await Keychain.getGenericPassword({
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      authenticationPrompt: {
        title: 'Authenticate to get credentials',
      },
    });
  }, []);

  const promptToSaveCredentials = useCallback(
    async (login: string, password: string) => {
      const creds = await Keychain.getGenericPassword({
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      });
      if (creds) {
        return false;
      }
      return new Promise<boolean>(resolve => {
        Alert.alert(
          'Save Credentials',
          'Do you want to save these credentials for Face ID login?',
          [
            {
              text: 'No',
              style: 'cancel',
              onPress: () => resolve(false),
            },
            {
              text: 'Yes',
              onPress: async () => {
                await Keychain.setGenericPassword(login, password, {
                  accessControl:
                    Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
                  storage: Keychain.STORAGE_TYPE.RSA,
                  authenticationPrompt: {
                    title: 'Authenticate to set credentials',
                  },
                });
                sendNotification(
                  'Credentials Saved',
                  'Your credentials have been saved securely.',
                );
                resolve(true);
              },
            },
          ],
          { cancelable: true },
        );
      });
    },
    [sendNotification],
  );

  return {
    credentialsExist,
    saveCredentials,
    getCredentials,
    promptToSaveCredentials,
  };
}
