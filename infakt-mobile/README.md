# inFakt Mobile Prototype

A React Native mobile application prototype for inFakt that demonstrates WebView authentication and integration with inFakt's OAuth2/PKCE flow.

## 🚀 Features

- **OAuth2/PKCE Authentication**: Secure login flow with inFakt's authentication system
- **WebView Integration**: Seamless integration with inFakt's web applications
- **Token Management**: Secure storage and management of access tokens
- **Clean Architecture**: Separation of concerns with dedicated services
- **iOS Support**: Optimized for iOS with native feel

## 📋 Requirements

- Node.js (14.0 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS testing)
- Xcode (for iOS development)

## 🛠️ Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure OAuth2 Settings**:
   - Update `AUTH_CONFIG.clientId` in `App.tsx` with your inFakt client ID
   - Ensure your inFakt OAuth2 application is configured to accept the redirect URI

3. **Start the development server**:
   ```bash
   npm start
   ```

4. **Run on iOS**:
   ```bash
   npm run ios
   ```

## 🏗️ Architecture

The application follows clean architecture principles with separation of concerns:

### Services

- **AuthService** (`services/AuthService.ts`): Handles OAuth2/PKCE authentication flow
- **WebViewService** (`services/WebViewService.ts`): Manages WebView communication and navigation

### Key Components

- **App.tsx**: Main application component with state management
- **WebView**: React Native WebView for displaying inFakt web applications

## 🔐 Authentication Flow

1. **Initial Load**: Check for existing authentication token
2. **Login**: OAuth2/PKCE flow with inFakt's authentication server
3. **Token Exchange**: Exchange authorization code for access token
4. **Storage**: Securely store tokens using Expo SecureStore
5. **WebView**: Load inFakt frontend with authenticated session

## 🌐 Supported URLs

- **Authentication**: `https://konto.sandbox-infakt.pl/` (OAuth2 login/registration)
- **Main Application**: `https://front.sandbox-infakt.pl/` (inFakt client dashboard)

## 📱 Usage

1. **Launch the app**: Open the application on your iOS device/simulator
2. **Login**: Tap "Login with inFakt" to start the authentication flow
3. **Authenticate**: Complete the OAuth2 flow in the web browser
4. **Access Dashboard**: View your inFakt dashboard in the WebView
5. **Logout**: Use the logout button to clear authentication and return to login

## 🔧 Configuration

### OAuth2 Configuration
```typescript
const AUTH_CONFIG = {
  authorizationEndpoint: 'https://konto.sandbox-infakt.pl/oauth/authorize',
  tokenEndpoint: 'https://konto.sandbox-infakt.pl/oauth/token',
  clientId: 'your-client-id', // Replace with actual client ID
  redirectUri: AuthSession.makeRedirectUri({ useProxy: true }),
  scopes: ['read', 'write'],
};
```

### WebView Configuration
```typescript
const WEBVIEW_CONFIG = {
  frontendUrl: 'https://front.sandbox-infakt.pl/',
  javaScriptEnabled: true,
  domStorageEnabled: true,
};
```

## 📦 Dependencies

- **expo**: React Native framework
- **react-native-webview**: WebView component
- **expo-auth-session**: OAuth2/PKCE authentication
- **expo-crypto**: Cryptographic functions for PKCE
- **expo-secure-store**: Secure token storage
- **expo-linking**: Deep linking support

## 🚀 Building for Production

To build the app for production:

```bash
# Build for iOS
expo build:ios

# Or using EAS Build (recommended)
eas build --platform ios
```

## 🔍 Troubleshooting

### Common Issues

1. **OAuth2 Client ID**: Ensure the client ID is correctly configured
2. **Redirect URI**: Make sure the redirect URI matches your OAuth2 app configuration
3. **Network Issues**: Check internet connectivity for authentication flows
4. **Token Storage**: Clear app data if experiencing authentication issues

### Debug Mode

Enable debug mode by checking the console logs for:
- Authentication flow steps
- WebView navigation events
- Token storage operations

## 📝 Notes

- This is a prototype for demonstration purposes
- The OAuth2 client ID needs to be provided by inFakt for production use
- WebView navigation is restricted to inFakt domains for security
- Tokens are stored securely using iOS Keychain

## 🤝 Contributing

This is a hackathon prototype. For production development, ensure:
- Proper error handling
- Unit tests
- Security audits
- Performance optimization
- Accessibility compliance

## 📄 License

MIT License - see LICENSE file for details. 
