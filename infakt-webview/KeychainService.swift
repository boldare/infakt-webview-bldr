//
//  KeychainService.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import Foundation
import Security

/// Service for securely storing and retrieving login credentials from iOS Keychain
class KeychainService {
    private let service = "pl.infakt.webview"
    private let credentialsKey = "login_credentials"
    
    // MARK: - Public Methods
    
    /// Stores login credentials securely in the keychain
    /// - Parameter credentials: The login credentials to store
    /// - Throws: CredentialError if storage fails
    func storeCredentials(_ credentials: LoginCredentials) throws {
        // Encode credentials to JSON data
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        
        guard let data = try? encoder.encode(credentials) else {
            throw CredentialError.encryptionError
        }
        
        // Create keychain query
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: credentialsKey,
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        
        // Delete existing item if it exists
        let deleteStatus = SecItemDelete(query as CFDictionary)
        if deleteStatus != errSecSuccess && deleteStatus != errSecItemNotFound {
            throw CredentialError.keychainError("Failed to delete existing credentials")
        }
        
        // Add new item
        let addStatus = SecItemAdd(query as CFDictionary, nil)
        if addStatus != errSecSuccess {
            throw CredentialError.keychainError("Failed to store credentials: \(addStatus)")
        }
        
        print("Credentials stored successfully in keychain")
    }
    
    /// Retrieves login credentials from the keychain
    /// - Returns: The stored login credentials
    /// - Throws: CredentialError if retrieval fails
    func retrieveCredentials() throws -> LoginCredentials {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: credentialsKey,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        guard status == errSecSuccess else {
            if status == errSecItemNotFound {
                throw CredentialError.notFound
            }
            throw CredentialError.keychainError("Failed to retrieve credentials: \(status)")
        }
        
        guard let data = result as? Data else {
            throw CredentialError.decryptionError
        }
        
        // Decode credentials from JSON data
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        
        do {
            let credentials = try decoder.decode(LoginCredentials.self, from: data)
            print("Credentials retrieved successfully from keychain")
            return credentials
        } catch {
            throw CredentialError.decryptionError
        }
    }
    
    /// Checks if credentials are stored in the keychain
    /// - Returns: True if credentials exist, false otherwise
    func hasStoredCredentials() -> Bool {
        do {
            _ = try retrieveCredentials()
            return true
        } catch {
            return false
        }
    }
    
    /// Deletes stored credentials from the keychain
    /// - Throws: CredentialError if deletion fails
    func deleteCredentials() throws {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: credentialsKey
        ]
        
        let status = SecItemDelete(query as CFDictionary)
        if status != errSecSuccess && status != errSecItemNotFound {
            throw CredentialError.keychainError("Failed to delete credentials: \(status)")
        }
        
        print("Credentials deleted from keychain")
    }
} 