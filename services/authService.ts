import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  isAuthenticated: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  created_at?: number;
}

const discovery = {
  authorizationEndpoint: "https://konto.sandbox-infakt.pl/auth/authorize",
  tokenEndpoint: "https://konto.sandbox-infakt.pl/oauth/token",
  revocationEndpoint: "https://konto.sandbox-infakt.pl/oauth/revoke",
};

class AuthService {
  private authState: AuthState = {
    accessToken: null,
    refreshToken: null,
    idToken: null,
    isAuthenticated: false,
  };

  private clientId = "VhmkABRfb4eZvd13YoZP2J3d7iiJUC0K8eaB_jwcFkU";
  private redirectUri = "infakt://auth/callback";

  async getAuthorizationUrl(): Promise<{
    url: string;
    codeVerifier: string;
  }> {
    try {
      const codeChallenge = await this.generateCodeChallenge();

      const params = new URLSearchParams({
        client_id: this.clientId,
        redirect_uri: this.redirectUri,
        response_type: "code",
        scope: "read write",
        code_challenge: codeChallenge.challenge,
        code_challenge_method: "S256",
      });

      const authUrl = `${discovery.authorizationEndpoint}?${params.toString()}`;

      return {
        url: authUrl,
        codeVerifier: codeChallenge.verifier,
      };
    } catch (error) {
      console.error("Error generating authorization URL:", error);
      throw error;
    }
  }

  async handleAuthCallback(
    url: string,
    codeVerifier: string
  ): Promise<TokenResponse> {
    try {
      const parsedUrl = new URL(url);
      const code = parsedUrl.searchParams.get("code");
      const error = parsedUrl.searchParams.get("error");

      if (error) {
        throw new Error(`Authorization error: ${error}`);
      }

      if (!code) {
        throw new Error("No authorization code received");
      }

      const tokenResponse = await this.exchangeCodeForToken(code, codeVerifier);

      this.authState = {
        accessToken: tokenResponse.access_token,
        refreshToken: tokenResponse.refresh_token || null,
        idToken: null,
        isAuthenticated: true,
      };

      await this.saveTokens(tokenResponse);

      return tokenResponse;
    } catch (error) {
      console.error("Auth callback error:", error);
      throw error;
    }
  }

  async login(): Promise<TokenResponse> {
    throw new Error(
      "Use WebView authentication instead. Call getAuthorizationUrl() first."
    );
  }

  private async generateCodeChallenge(): Promise<{
    verifier: string;
    challenge: string;
  }> {
    const array = new Uint8Array(32);
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }

    const verifier = Array.from(array, (byte) =>
      String.fromCharCode(byte)
    ).join("");

    const base64Verifier = btoa(verifier)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const challenge = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      base64Verifier,
      { encoding: Crypto.CryptoEncoding.BASE64 }
    );

    const base64Challenge = challenge
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    return {
      verifier: base64Verifier,
      challenge: base64Challenge,
    };
  }

  private async exchangeCodeForToken(
    code: string,
    codeVerifier: string
  ): Promise<TokenResponse> {
    try {
      const tokenRequestParams = {
        grant_type: "authorization_code",
        code,
        redirect_uri: this.redirectUri,
        client_id: this.clientId,
        code_verifier: codeVerifier,
      };

      const response = await fetch(discovery.tokenEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: Object.entries(tokenRequestParams)
          .map(
            ([key, value]) =>
              `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
          )
          .join("&"),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Token exchange failed: ${response.status} ${errorText}`
        );
      }

      const tokenData: TokenResponse = await response.json();
      return tokenData;
    } catch (error) {
      console.error("Token exchange error:", error);
      throw error;
    }
  }

  async refreshAccessToken(): Promise<TokenResponse> {
    try {
      if (!this.authState.refreshToken) {
        throw new Error("No refresh token available");
      }

      const tokenRequestParams = {
        grant_type: "refresh_token",
        refresh_token: this.authState.refreshToken,
        client_id: this.clientId,
      };

      const response = await fetch(discovery.tokenEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: Object.entries(tokenRequestParams)
          .map(
            ([key, value]) =>
              `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
          )
          .join("&"),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Token refresh failed: ${response.status} ${errorText}`
        );
      }

      const tokenData: TokenResponse = await response.json();

      this.authState = {
        ...this.authState,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || this.authState.refreshToken,
      };

      await this.saveTokens(tokenData);
      return tokenData;
    } catch (error) {
      console.error("Token refresh error:", error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.authState.accessToken) {
        try {
          await fetch(discovery.revocationEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: `token=${encodeURIComponent(
              this.authState.accessToken
            )}&client_id=${encodeURIComponent(this.clientId)}`,
          });
        } catch (error) {
          // Continue with logout even if token revocation fails
        }
      }

      this.authState = {
        accessToken: null,
        refreshToken: null,
        idToken: null,
        isAuthenticated: false,
      };

      await AsyncStorage.multiRemove([
        "accessToken",
        "refreshToken",
        "idToken",
      ]);
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  getWebViewClearScript(): string {
    return `
      (function() {
        try {
          if (window.localStorage) {
            window.localStorage.clear();
          }
          
          if (window.sessionStorage) {
            window.sessionStorage.clear();
          }
          
          if (window.indexedDB) {
            window.indexedDB.databases().then(databases => {
              databases.forEach(db => {
                if (db.name) {
                  window.indexedDB.deleteDatabase(db.name);
                }
              });
            }).catch(e => console.log('IndexedDB clear error:', e));
          }
          
          document.cookie.split(";").forEach(function(c) { 
            document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
          });
          
          if ('caches' in window) {
            caches.keys().then(names => {
              names.forEach(name => {
                caches.delete(name);
              });
            }).catch(e => console.log('Cache clear error:', e));
          }
        } catch (error) {
          console.error('Error clearing WebView:', error);
        }
      })();
    `;
  }

  async loadTokens(): Promise<AuthState> {
    try {
      const [accessToken, refreshToken, idToken] = await AsyncStorage.multiGet([
        "accessToken",
        "refreshToken",
        "idToken",
      ]);

      this.authState = {
        accessToken: accessToken[1],
        refreshToken: refreshToken[1],
        idToken: idToken[1],
        isAuthenticated: !!accessToken[1],
      };

      return this.authState;
    } catch (error) {
      console.error("Load tokens error:", error);
      return this.authState;
    }
  }

  public async saveTokens(tokens: TokenResponse): Promise<void> {
    try {
      const pairs: [string, string][] = [];

      if (tokens.access_token) pairs.push(["accessToken", tokens.access_token]);
      if (tokens.refresh_token)
        pairs.push(["refreshToken", tokens.refresh_token]);

      await AsyncStorage.multiSet(pairs);
    } catch (error) {
      console.error("Save tokens error:", error);
    }
  }

  getAuthState(): AuthState {
    return this.authState;
  }

  isAuthenticated(): boolean {
    return this.authState.isAuthenticated && !!this.authState.accessToken;
  }

  async validateStoredTokens(tokens: {
    accessToken: string;
    refreshToken?: string;
    idToken?: string;
  }): Promise<boolean> {
    try {
      const response = await fetch(
        `https://konto.sandbox-infakt.pl/api/users/me`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${tokens.accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        return true;
      } else if (response.status === 401 && tokens.refreshToken) {
        try {
          const refreshResponse = await this.refreshTokenWithRefreshToken(
            tokens.refreshToken
          );

          if (refreshResponse) {
            await this.saveTokens(refreshResponse);
            return true;
          }
        } catch (refreshError) {
          console.error(
            "📋 [AuthService] ❌ Błąd odświeżania tokenów:",
            refreshError
          );
        }
      }

      return false;
    } catch (error) {
      console.error(
        "📋 [AuthService] ❌ Błąd podczas walidacji tokenów:",
        error
      );

      if (error instanceof Error) {
        console.error("📋 [AuthService] Szczegóły błędu:", {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      }

      return false;
    }
  }

  private async refreshTokenWithRefreshToken(
    refreshToken: string
  ): Promise<TokenResponse | null> {
    try {
      const response = await fetch(discovery.tokenEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          client_id: this.clientId,
        }),
      });

      if (response.ok) {
        const tokenResponse = await response.json();
        return tokenResponse as TokenResponse;
      }

      return null;
    } catch (error) {
      console.error("Error refreshing token:", error);
      return null;
    }
  }
}

export default new AuthService();
