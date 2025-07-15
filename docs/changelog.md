# Changelog

## [Unreleased]

### Added

- Created inFakt mobile prototype with React Native and Expo
- Implemented OAuth2/PKCE authentication flow for inFakt login
- Added WebView integration for inFakt web applications
- Created AuthService for handling authentication logic
- Created WebViewService for managing WebView communication
- Added secure token storage using Expo SecureStore
- Implemented deep linking support for OAuth2 redirect
- Added comprehensive README with setup and usage instructions
- Configured app.json for iOS deployment with proper scheme
- Enhanced CSS injection to hide `.trial-bar` class elements in WebView with robust timing, mutation observer, and multiple selector support
- Added URL change detection to re-execute trial-bar hiding logic on navigation changes in single-page applications
- Added PhotoButton component with camera functionality and photo thumbnail display
- Implemented photo capture from camera and photo library selection
- Added photo button overlay that appears integrated with the WebView interface
- Configured camera and media library permissions for photo functionality
- Implemented custom OAuth2 flow with full-screen presentation using WebBrowser instead of AuthSession
- Replaced ASWebAuthenticationSession with WebBrowser.openBrowserAsync for true full-screen authentication
- Added manual PKCE implementation with secure code verifier generation
- Implemented custom URL redirect handling for OAuth2 flow
- Enhanced token exchange with proper error handling and validation
- Added comprehensive WebBrowser customization for authentication screen appearance
- Customized toolbar colors, controls, and behavior for both iOS and Android platforms
- Disabled website title display and share menu for cleaner authentication experience
- Created native AuthWebView component for truly native authentication experience
- Replaced WebBrowser with embedded WebView to remove browser-like interface elements
- Added custom native header with branding and navigation controls
- Implemented OAuth2 callback handling within WebView for seamless authentication

### Changed

- Refactored App.tsx to use service-based architecture
- Improved separation of concerns following Clean Code principles
- Enhanced error handling and loading states
- Migrated from AuthSession to custom WebBrowser-based OAuth2 implementation
- Updated redirect URI handling from AuthSession.makeRedirectUri to Linking.createURL
- Replaced WebBrowser authentication with native WebView-based authentication flow
- Updated AuthService API to support native authentication (prepareAuthURL, handleAuthCallback)
- Enhanced app state management to support authentication flow states

### Fixed

- Fixed PKCE code challenge generation by implementing manual random string generation instead of using non-existent AuthSession.AuthRequest.makeCodeChallenge
- Fixed Base64URL encoding by using Base64 and manually converting to URL-safe format
- Removed useProxy parameter from AuthSession configuration to fix compatibility issues
- Fixed React Native crypto compatibility by replacing crypto.getRandomValues with Math.random

### Features

- OAuth2/PKCE authentication with https://konto.sandbox-infakt.pl/
- WebView integration with https://front.sandbox-infakt.pl/
- Secure token management and storage
- Clean architecture with dedicated services
- iOS-optimized UI with native feel
- Logout functionality with complete token cleanup

### Technical Details

- Dependencies: react-native-webview, expo-auth-session, expo-crypto, expo-secure-store, expo-linking
- Services: AuthService (authentication), WebViewService (WebView management)
- Architecture: Clean separation of concerns, SOLID principles
- Security: Tokens stored in iOS Keychain, navigation restricted to inFakt domains
- Configuration: OAuth2 endpoints, WebView settings, deep linking scheme
