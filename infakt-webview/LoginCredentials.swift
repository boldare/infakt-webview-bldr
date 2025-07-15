//
//  LoginCredentials.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import Foundation

/// Represents user login credentials for Face ID authentication
struct LoginCredentials: Codable {
    let username: String
    let password: String
    let savedAt: Date
    
    init(username: String, password: String) {
        self.username = username
        self.password = password
        self.savedAt = Date()
    }
}

/// Errors related to credential operations
enum CredentialError: Error, LocalizedError {
    case invalidCredentials
    case encryptionError
    case decryptionError
    case notFound
    case keychainError(String)
    
    var errorDescription: String? {
        switch self {
        case .invalidCredentials:
            return "Invalid credentials provided"
        case .encryptionError:
            return "Failed to encrypt credentials"
        case .decryptionError:
            return "Failed to decrypt credentials"
        case .notFound:
            return "No stored credentials found"
        case .keychainError(let message):
            return "Keychain error: \(message)"
        }
    }
} 