import { useCallback } from "react";
import { BiometricCredentials } from "../utils/webViewScripts";

export interface WebViewMessage {
  type: string;
  [key: string]: any;
}

export interface SessionData {
  accessToken?: string;
  sessionToken?: string;
  isLoggedIn: boolean;
  url: string;
}

export interface UseWebViewMessagesOptions {
  onFormCredentialsCaptured?: (credentials: BiometricCredentials) => void;
  onSessionExtracted?: (sessionData: SessionData) => void;
  onSessionExtractionError?: (error: string) => void;
  onImageCaptured?: (imageUri: string) => void;
  onUnknownMessage?: (message: WebViewMessage) => void;
}

export const useWebViewMessages = (options: UseWebViewMessagesOptions = {}) => {
  const {
    onFormCredentialsCaptured,
    onSessionExtracted,
    onSessionExtractionError,
    onImageCaptured,
    onUnknownMessage,
  } = options;

  const handleMessage = useCallback(
    (event: any) => {
      try {
        const data: WebViewMessage = JSON.parse(event.nativeEvent.data);

        switch (data.type) {
          case "FORM_CREDENTIALS_CAPTURED":
            console.log("🔐 [useWebViewMessages] Form credentials captured");

            if (onFormCredentialsCaptured && data.username && data.password) {
              onFormCredentialsCaptured({
                username: data.username,
                password: data.password,
              });
            }
            break;

          case "SESSION_EXTRACTED":
            if (data.isLoggedIn) {
              console.log(
                "🔔 [useWebViewMessages] Session extracted - user logged in"
              );

              const sessionData: SessionData = {
                accessToken: data.accessToken,
                sessionToken: data.sessionToken,
                isLoggedIn: data.isLoggedIn,
                url: data.url,
              };

              if (onSessionExtracted) {
                onSessionExtracted(sessionData);
              }
            }
            break;

          case "SESSION_EXTRACTION_ERROR":
            console.error(
              "🔔 [useWebViewMessages] Session extraction error:",
              data.error
            );

            if (onSessionExtractionError) {
              onSessionExtractionError(data.error);
            }
            break;

          case "IMAGE_CAPTURED":
            if (onImageCaptured) {
              onImageCaptured(data.imageUri);
            }
            break;

          default:
            if (onUnknownMessage) {
              onUnknownMessage(data);
            }
            break;
        }
      } catch (error) {
        console.error("🔔 [useWebViewMessages] Message parsing error:", error);
      }
    },
    [
      onFormCredentialsCaptured,
      onSessionExtracted,
      onSessionExtractionError,
      onImageCaptured,
      onUnknownMessage,
    ]
  );

  const createSessionTokenResponse = useCallback((sessionData: SessionData) => {
    const sessionToken =
      sessionData.accessToken ||
      sessionData.sessionToken ||
      `session_${Date.now()}`;

    return {
      access_token: sessionToken,
      token_type: "Bearer",
      expires_in: 3600,
      scope: "read write",
      created_at: Math.floor(Date.now() / 1000),
    };
  }, []);

  return {
    handleMessage,
    createSessionTokenResponse,
  };
};
