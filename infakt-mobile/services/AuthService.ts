import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';

interface AuthConfig {
  authorizationEndpoint: string;
  tokenEndpoint: string;
  clientId: string;
  redirectUri: string;
  scopes: string[];
}

interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface AuthResult {
  success: boolean;
  tokens?: AuthTokens;
  error?: string;
}

export interface AuthURLResult {
  authUrl: string;
  codeVerifier: string;
  state: string;
}

class AuthService {
  private config: AuthConfig;
  private readonly STORAGE_KEY = 'accessToken';
  private readonly REFRESH_TOKEN_KEY = 'refreshToken';


  constructor(config: AuthConfig) {
    this.config = config;
  }

  async checkExistingAuth(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(this.STORAGE_KEY);
    } catch (error) {
      console.error('Error checking existing auth:', error);
      return null;
    }
  }

  async prepareAuthURL(): Promise<AuthURLResult> {
    try {
      const { codeVerifier, codeChallenge } = await this.generatePKCEChallenge();
      const state = this.generateRandomState();

      // Store code verifier for later use
      await SecureStore.setItemAsync('codeVerifier', codeVerifier);
      await SecureStore.setItemAsync('authState', state);

      // Build authorization URL
      const authUrl = this.buildAuthUrl(codeChallenge, state);

      return {
        authUrl,
        codeVerifier,
        state,
      };
    } catch (error) {
      console.error('Error preparing auth URL:', error);
      throw new Error('Failed to prepare authentication URL');
    }
  }

  async handleAuthCallback(code: string, state: string): Promise<AuthResult> {
    try {
      // Verify state parameter
      const storedState = await SecureStore.getItemAsync('authState');
      if (!storedState || storedState !== state) {
        return { success: false, error: 'Invalid state parameter' };
      }

      // Get stored code verifier
      const codeVerifier = await SecureStore.getItemAsync('codeVerifier');
      if (!codeVerifier) {
        return { success: false, error: 'Missing code verifier' };
      }

      // Exchange code for tokens
      const tokens = await this.exchangeCodeForTokens(code, codeVerifier);
      if (!tokens) {
        return { success: false, error: 'Failed to exchange code for tokens' };
      }

      // Store tokens securely
      await this.storeTokens(tokens);

      // Clean up temporary storage
      await SecureStore.deleteItemAsync('codeVerifier');
      await SecureStore.deleteItemAsync('authState');

      return { success: true, tokens };
    } catch (error) {
      console.error('Auth callback error:', error);
      return { success: false, error: 'Authentication failed' };
    }
  }

  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(this.STORAGE_KEY);
      await SecureStore.deleteItemAsync(this.REFRESH_TOKEN_KEY);
      await SecureStore.deleteItemAsync('codeVerifier');
      await SecureStore.deleteItemAsync('authState');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  private buildAuthUrl(codeChallenge: string, state: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: 'code',
      scope: this.config.scopes.join(' '),
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state: state,
    });

    return `${this.config.authorizationEndpoint}?${params.toString()}`;
  }

  private async generatePKCEChallenge(): Promise<{ codeVerifier: string; codeChallenge: string }> {
    const codeVerifier = this.generateRandomString(128);
    const codeChallenge = await this.generateCodeChallenge(codeVerifier);

    return { codeVerifier, codeChallenge };
  }

  private async generateCodeChallenge(verifier: string): Promise<string> {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      verifier,
      { encoding: Crypto.CryptoEncoding.BASE64 }
    );
    // Convert to URL-safe base64
    return digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

    private generateRandomString(length: number): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    let result = '';

    for (let i = 0; i < length; i++) {
      result += charset.charAt(Math.floor(Math.random() * charset.length));
    }

    return result;
  }

  private generateRandomState(): string {
    return this.generateRandomString(32);
  }

  private async exchangeCodeForTokens(code: string, codeVerifier: string): Promise<AuthTokens | null> {
    try {
      const response = await fetch(this.config.tokenEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: this.config.redirectUri,
          client_id: this.config.clientId,
          code_verifier: codeVerifier,
        }).toString(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Token exchange failed:', errorText);
        return null;
      }

      const data = await response.json();
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
      };
    } catch (error) {
      console.error('Token exchange error:', error);
      return null;
    }
  }

  private async storeTokens(tokens: AuthTokens): Promise<void> {
    try {
      await SecureStore.setItemAsync(this.STORAGE_KEY, tokens.accessToken);

      if (tokens.refreshToken) {
        await SecureStore.setItemAsync(this.REFRESH_TOKEN_KEY, tokens.refreshToken);
      }
    } catch (error) {
      console.error('Error storing tokens:', error);
    }
  }
}

export default AuthService;
