# iOS OAuth2 Integration Guide for Authorization Server

This guide provides step-by-step instructions for integrating OAuth2 authentication in iOS applications with the authorization server.

## Prerequisites

- iOS 13.0+ (for ASWebAuthenticationSession support)
- Swift 5.0+
- Xcode 12.0+
- Registered OAuth client credentials (contact the backend team)

## OAuth2 Configuration

### Server Endpoints

```
Base URL: https://konto.sandbox-infakt.pl

Authorization Endpoint: /auth/authorize
Token Endpoint: /oauth/token
Token Revocation: /oauth/revoke
User Info Endpoint: /api/users/me
```

### Client Configuration

For iOS applications, you'll receive:
- **Client ID**: VhmkABRfb4eZvd13YoZP2J3d7iiJUC0K8eaB_jwcFkU
- **Redirect URI**: Your app's custom URL scheme (e.g., `infakt://auth/callback`)
- **Note**: iOS clients are configured as **public clients** (no client secret required)

## Implementation Steps

### 1. Configure URL Schemes

Add your custom URL scheme to `Info.plist`:

```xml
<key>CFBundleURLTypes</key>
<array>
    <dict>
        <key>CFBundleURLSchemes</key>
        <array>
            <string>yourapp</string>
        </array>
    </dict>
</array>
```

### 2. OAuth2 Flow Implementation

#### 2.1 Authorization Request

```swift
import AuthenticationServices
import CryptoKit

class OAuthManager {
    static let shared = OAuthManager()
    
    private let clientId = "VhmkABRfb4eZvd13YoZP2J3d7iiJUC0K8eaB_jwcFkU"
    private let redirectUri = "infakt://auth/callback"
    private let baseURL = "https://konto.sandbox-infakt.pl"
    
    private var currentSession: ASWebAuthenticationSession?
    private var codeVerifier: String?
    private var codeChallenge: String?
    
    // PKCE implementation for enhanced security
    private func generateCodeVerifier() -> String {
        var buffer = [UInt8](repeating: 0, count: 32)
        _ = SecRandomCopyBytes(kSecRandomDefault, buffer.count, &buffer)
        return Data(buffer).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
    
    private func generateCodeChallenge(from verifier: String) -> String {
        let data = verifier.data(using: .utf8)!
        let hash = SHA256.hash(data: data)
        return Data(hash).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
    
    func startAuthorization(from presentingViewController: UIViewController, 
                          completion: @escaping (Result<String, Error>) -> Void) {
        // Generate PKCE parameters
        codeVerifier = generateCodeVerifier()
        codeChallenge = generateCodeChallenge(from: codeVerifier!)
        
        // Build authorization URL
        var components = URLComponents(string: "\(baseURL)/auth/authorize")!
        components.queryItems = [
            URLQueryItem(name: "client_id", value: clientId),
            URLQueryItem(name: "redirect_uri", value: redirectUri),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: "read write"),
            URLQueryItem(name: "code_challenge", value: codeChallenge),
            URLQueryItem(name: "code_challenge_method", value: "S256")
        ]
        
        let authURL = components.url!
        let callbackURL = URL(string: redirectUri)!
        
        // Create and start authentication session
        currentSession = ASWebAuthenticationSession(
            url: authURL,
            callbackURLScheme: callbackURL.scheme
        ) { [weak self] callbackURL, error in
            guard let self = self else { return }
            
            if let error = error {
                completion(.failure(error))
                return
            }
            
            guard let callbackURL = callbackURL,
                  let components = URLComponents(url: callbackURL, resolvingAgainstBaseURL: false),
                  let code = components.queryItems?.first(where: { $0.name == "code" })?.value else {
                completion(.failure(OAuthError.invalidCallback))
                return
            }
            
            completion(.success(code))
        }
        
        currentSession?.presentationContextProvider = presentingViewController
        currentSession?.prefersEphemeralWebBrowserSession = true
        currentSession?.start()
    }
}

// MARK: - Presentation Context Provider
extension UIViewController: ASWebAuthenticationPresentationContextProviding {
    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return self.view.window!
    }
}
```

#### 2.2 Token Exchange

```swift
struct TokenResponse: Codable {
    let accessToken: String
    let tokenType: String
    let expiresIn: Int
    let refreshToken: String?
    let scope: String
    let createdAt: Int
    
    enum CodingKeys: String, CodingKey {
        case accessToken = "access_token"
        case tokenType = "token_type"
        case expiresIn = "expires_in"
        case refreshToken = "refresh_token"
        case scope
        case createdAt = "created_at"
    }
}

extension OAuthManager {
    func exchangeCodeForToken(code: String, 
                            completion: @escaping (Result<TokenResponse, Error>) -> Void) {
        guard let codeVerifier = self.codeVerifier else {
            completion(.failure(OAuthError.missingCodeVerifier))
            return
        }
        
        let url = URL(string: "\(baseURL)/oauth/token")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        
        let parameters = [
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": redirectUri,
            "client_id": clientId,
            "code_verifier": codeVerifier
        ]
        
        let bodyString = parameters
            .map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed)!)" }
            .joined(separator: "&")
        
        request.httpBody = bodyString.data(using: .utf8)
        
        URLSession.shared.dataTask(with: request) { data, response, error in
            if let error = error {
                completion(.failure(error))
                return
            }
            
            guard let data = data else {
                completion(.failure(OAuthError.noData))
                return
            }
            
            do {
                let tokenResponse = try JSONDecoder().decode(TokenResponse.self, from: data)
                // Store tokens securely in Keychain
                self.storeTokens(tokenResponse)
                completion(.success(tokenResponse))
            } catch {
                completion(.failure(error))
            }
        }.resume()
    }
}
```

#### 2.3 Secure Token Storage

```swift
import Security

extension OAuthManager {
    private func storeTokens(_ tokenResponse: TokenResponse) {
        // Store access token
        storeInKeychain(key: "access_token", value: tokenResponse.accessToken)
        
        // Store refresh token if available
        if let refreshToken = tokenResponse.refreshToken {
            storeInKeychain(key: "refresh_token", value: refreshToken)
        }
        
        // Store expiration time
        let expirationTime = Date().timeIntervalSince1970 + Double(tokenResponse.expiresIn)
        storeInKeychain(key: "token_expiration", value: String(expirationTime))
    }
    
    private func storeInKeychain(key: String, value: String) {
        let data = value.data(using: .utf8)!
        
        let query: [CFString: Any] = [
            kSecClass: kSecClassGenericPassword,
            kSecAttrAccount: key,
            kSecAttrService: "com.yourapp.oauth",
            kSecValueData: data,
            kSecAttrAccessible: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        
        // Delete existing item
        SecItemDelete(query as CFDictionary)
        
        // Add new item
        SecItemAdd(query as CFDictionary, nil)
    }
    
    func getAccessToken() -> String? {
        return getFromKeychain(key: "access_token")
    }
    
    private func getFromKeychain(key: String) -> String? {
        let query: [CFString: Any] = [
            kSecClass: kSecClassGenericPassword,
            kSecAttrAccount: key,
            kSecAttrService: "com.yourapp.oauth",
            kSecReturnData: true,
            kSecMatchLimit: kSecMatchLimitOne
        ]
        
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        guard status == errSecSuccess,
              let data = result as? Data,
              let value = String(data: data, encoding: .utf8) else {
            return nil
        }
        
        return value
    }
}
```

### 3. API Requests with Access Token

```swift
class APIClient {
    static let shared = APIClient()
    private let baseURL = "https://konto.sandbox-infakt.pl"
    
    func getCurrentUser(completion: @escaping (Result<User, Error>) -> Void) {
        guard let accessToken = OAuthManager.shared.getAccessToken() else {
            completion(.failure(APIError.unauthorized))
            return
        }
        
        let url = URL(string: "\(baseURL)/api/users/me")!
        var request = URLRequest(url: url)
        request.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        
        URLSession.shared.dataTask(with: request) { data, response, error in
            if let error = error {
                completion(.failure(error))
                return
            }
            
            if let httpResponse = response as? HTTPURLResponse,
               httpResponse.statusCode == 401 {
                // Token expired, refresh it
                self.refreshTokenAndRetry {
                    self.getCurrentUser(completion: completion)
                }
                return
            }
            
            guard let data = data else {
                completion(.failure(APIError.noData))
                return
            }
            
            do {
                let user = try JSONDecoder().decode(User.self, from: data)
                completion(.success(user))
            } catch {
                completion(.failure(error))
            }
        }.resume()
    }
}
```

### 4. Token Refresh

```swift
extension OAuthManager {
    func refreshAccessToken(completion: @escaping (Result<TokenResponse, Error>) -> Void) {
        guard let refreshToken = getFromKeychain(key: "refresh_token") else {
            completion(.failure(OAuthError.noRefreshToken))
            return
        }
        
        let url = URL(string: "\(baseURL)/oauth/token")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        
        let parameters = [
            "grant_type": "refresh_token",
            "refresh_token": refreshToken,
            "client_id": clientId
        ]
        
        let bodyString = parameters
            .map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed)!)" }
            .joined(separator: "&")
        
        request.httpBody = bodyString.data(using: .utf8)
        
        URLSession.shared.dataTask(with: request) { [weak self] data, response, error in
            if let error = error {
                completion(.failure(error))
                return
            }
            
            guard let data = data else {
                completion(.failure(OAuthError.noData))
                return
            }
            
            do {
                let tokenResponse = try JSONDecoder().decode(TokenResponse.self, from: data)
                self?.storeTokens(tokenResponse)
                completion(.success(tokenResponse))
            } catch {
                completion(.failure(error))
            }
        }.resume()
    }
}
```

### 5. Logout Implementation

```swift
extension OAuthManager {
    func logout(completion: @escaping (Result<Void, Error>) -> Void) {
        guard let accessToken = getAccessToken() else {
            clearStoredTokens()
            completion(.success(()))
            return
        }
        
        let url = URL(string: "\(baseURL)/oauth/revoke")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        
        let parameters = [
            "token": accessToken,
            "client_id": clientId
        ]
        
        let bodyString = parameters
            .map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed)!)" }
            .joined(separator: "&")
        
        request.httpBody = bodyString.data(using: .utf8)
        
        URLSession.shared.dataTask(with: request) { [weak self] _, _, error in
            self?.clearStoredTokens()
            
            if let error = error {
                completion(.failure(error))
            } else {
                completion(.success(()))
            }
        }.resume()
    }
    
    private func clearStoredTokens() {
        let keys = ["access_token", "refresh_token", "token_expiration"]
        for key in keys {
            let query: [CFString: Any] = [
                kSecClass: kSecClassGenericPassword,
                kSecAttrAccount: key,
                kSecAttrService: "com.yourapp.oauth"
            ]
            SecItemDelete(query as CFDictionary)
        }
    }
}
```

## Usage Example

```swift
class LoginViewController: UIViewController {
    @IBAction func loginButtonTapped(_ sender: UIButton) {
        OAuthManager.shared.startAuthorization(from: self) { [weak self] result in
            switch result {
            case .success(let code):
                // Exchange authorization code for tokens
                OAuthManager.shared.exchangeCodeForToken(code: code) { tokenResult in
                    switch tokenResult {
                    case .success(let tokenResponse):
                        print("Login successful!")
                        DispatchQueue.main.async {
                            self?.navigateToMainScreen()
                        }
                    case .failure(let error):
                        print("Token exchange failed: \(error)")
                        DispatchQueue.main.async {
                            self?.showError(error)
                        }
                    }
                }
                
            case .failure(let error):
                print("Authorization failed: \(error)")
                DispatchQueue.main.async {
                    self?.showError(error)
                }
            }
        }
    }
}
```

## Error Handling

```swift
enum OAuthError: LocalizedError {
    case invalidCallback
    case missingCodeVerifier
    case noData
    case noRefreshToken
    
    var errorDescription: String? {
        switch self {
        case .invalidCallback:
            return "Invalid callback URL or missing authorization code"
        case .missingCodeVerifier:
            return "Code verifier is missing"
        case .noData:
            return "No data received from server"
        case .noRefreshToken:
            return "No refresh token available"
        }
    }
}

enum APIError: LocalizedError {
    case unauthorized
    case noData
    
    var errorDescription: String? {
        switch self {
        case .unauthorized:
            return "User is not authorized"
        case .noData:
            return "No data received"
        }
    }
}
```

## Security Best Practices

1. **Use PKCE**: Always implement PKCE (Proof Key for Code Exchange) for public clients
2. **Secure Storage**: Store tokens in iOS Keychain with appropriate access controls
3. **Token Expiration**: Check token expiration before making API calls
4. **Automatic Refresh**: Implement automatic token refresh when access token expires
5. **Ephemeral Sessions**: Use `prefersEphemeralWebBrowserSession = true` to prevent session persistence
6. **Certificate Pinning**: Consider implementing certificate pinning for additional security
7. **Biometric Authentication**: Add Face ID/Touch ID protection for sensitive operations

## Testing

### Unit Tests Example

```swift
import XCTest
@testable import YourApp

class OAuthManagerTests: XCTestCase {
    func testCodeChallengeGeneration() {
        let manager = OAuthManager.shared
        let verifier = "test_verifier"
        let challenge = manager.generateCodeChallenge(from: verifier)
        
        XCTAssertNotEqual(verifier, challenge)
        XCTAssertFalse(challenge.contains("+"))
        XCTAssertFalse(challenge.contains("/"))
        XCTAssertFalse(challenge.contains("="))
    }
    
    func testTokenStorage() {
        let tokenResponse = TokenResponse(
            accessToken: "test_access_token",
            tokenType: "Bearer",
            expiresIn: 1800,
            refreshToken: "test_refresh_token",
            scope: "read write",
            createdAt: Int(Date().timeIntervalSince1970)
        )
        
        OAuthManager.shared.storeTokens(tokenResponse)
        
        let retrievedToken = OAuthManager.shared.getAccessToken()
        XCTAssertEqual(retrievedToken, "test_access_token")
    }
}
```

## Troubleshooting

### Common Issues

1. **Redirect URI Mismatch**
   - Ensure the redirect URI in your app matches exactly what's registered on the server
   - Check for trailing slashes and URL encoding

2. **Invalid Client**
   - Verify your client ID is correct
   - Ensure the client is registered as a public client (non-confidential)

3. **Network Errors**
   - Implement proper retry logic with exponential backoff
   - Handle offline scenarios gracefully

4. **Token Expiration**
   - Access tokens expire after 30 minutes
   - Implement automatic refresh before expiration

## Support

For client registration or server-side issues, contact the backend team with:
- Your application bundle identifier
- Desired redirect URI
- Application name and description

## Additional Resources

- [OAuth 2.0 for Native Apps (RFC 8252)](https://tools.ietf.org/html/rfc8252)
- [PKCE (RFC 7636)](https://tools.ietf.org/html/rfc7636)
- [Apple's Authentication Services Documentation](https://developer.apple.com/documentation/authenticationservices)
