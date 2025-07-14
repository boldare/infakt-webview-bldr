import { useCallback, useState } from "react";
import { BiometricCredentials } from "../utils/webViewScripts";

export interface FormCaptureState {
  biometricCredentials: BiometricCredentials | null;
  formCredentials: BiometricCredentials | null;
  isCapturing: boolean;
}

export interface UseFormCaptureOptions {
  onCredentialsCaptured?: (
    credentials: BiometricCredentials,
    source: "biometric" | "form"
  ) => void;
  onError?: (error: string) => void;
}

export const useFormCapture = (options: UseFormCaptureOptions = {}) => {
  const { onCredentialsCaptured, onError } = options;

  const [state, setState] = useState<FormCaptureState>({
    biometricCredentials: null,
    formCredentials: null,
    isCapturing: false,
  });

  const setBiometricCredentials = useCallback(
    (credentials: BiometricCredentials | null) => {
      setState((prev) => ({
        ...prev,
        biometricCredentials: credentials,
      }));

      if (credentials && onCredentialsCaptured) {
        onCredentialsCaptured(credentials, "biometric");
      }
    },
    [onCredentialsCaptured]
  );

  const setFormCredentials = useCallback(
    (credentials: BiometricCredentials | null) => {
      setState((prev) => ({
        ...prev,
        formCredentials: credentials,
      }));

      if (credentials && onCredentialsCaptured) {
        onCredentialsCaptured(credentials, "form");
      }
    },
    [onCredentialsCaptured]
  );

  const setIsCapturing = useCallback((capturing: boolean) => {
    setState((prev) => ({
      ...prev,
      isCapturing: capturing,
    }));
  }, []);

  const getCredentialsForSaving = useCallback(
    (isBiometricLogin: boolean): BiometricCredentials | null => {
      const credentials = isBiometricLogin
        ? state.biometricCredentials
        : state.formCredentials;

      return credentials;
    },
    [state.biometricCredentials, state.formCredentials]
  );

  const clearCredentials = useCallback(() => {
    setState({
      biometricCredentials: null,
      formCredentials: null,
      isCapturing: false,
    });
  }, []);

  const hasAnyCredentials = useCallback((): boolean => {
    return !!(state.biometricCredentials || state.formCredentials);
  }, [state.biometricCredentials, state.formCredentials]);

  const validateCredentials = useCallback(
    (credentials: BiometricCredentials | null): boolean => {
      if (!credentials) return false;

      const isValid = !!(
        credentials.username &&
        credentials.password &&
        credentials.username.trim().length > 0 &&
        credentials.password.trim().length > 0
      );

      if (!isValid && onError) {
        onError("Dane logowania są niepełne lub nieprawidłowe");
      }

      return isValid;
    },
    [onError]
  );

  return {
    ...state,
    setBiometricCredentials,
    setFormCredentials,
    setIsCapturing,
    getCredentialsForSaving,
    clearCredentials,
    hasAnyCredentials,
    validateCredentials,
  };
};
