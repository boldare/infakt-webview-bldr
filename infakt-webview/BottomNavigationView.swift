//
//  BottomNavigationView.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import SwiftUI

enum NavigationItem: String, CaseIterable {
    case przychody = "Przychody"
    case produkty = "Produkty"
    case klienci = "Klienci"
    case wiecej = "Więcej"
    
    var icon: String {
        switch self {
        case .przychody: return "doc.text"
        case .produkty: return "cube.box"
        case .klienci: return "person.2"
        case .wiecej: return "ellipsis"
        }
    }
    
    var url: String {
        switch self {
        case .przychody: return "/faktury"
        case .produkty: return "/produkty"
        case .klienci: return "/klienci"
        case .wiecej: return ""
        }
    }
}

enum MoreNavigationItem: String, CaseIterable {
    case profil = "Profil"
    case search = "Szukaj"
    case statistics = "Statystyki"
    case settings = "Ustawienia"
    case help = "Pomoc"
    case logout = "Wyloguj się"
    
    var icon: String {
        switch self {
        case .profil: return "person.crop.circle"
        case .search: return "magnifyingglass"
        case .statistics: return "chart.bar"
        case .settings: return "gear"
        case .help: return "questionmark.circle"
        case .logout: return "arrow.right.square"
        }
    }
    
    var url: String {
        switch self {
        case .profil: return "PROFIL_TRIGGER"
        case .search: return "https://app.sandbox-infakt.pl/app/wyszukiwarka/przychody?tooltip=open"
        case .statistics: return "https://app.sandbox-infakt.pl/app/finanse/statystyki/faktury"
        case .settings: return "https://app.sandbox-infakt.pl/app/ustawienia/konto/dane_firmy"
        case .help: return "https://pomoc.infakt.pl/hc/pl"
        case .logout: return "LOGOUT_TRIGGER"
        }
    }
}

struct BottomNavigationView: View {
    @Binding var selectedItem: NavigationItem
    @State private var showMoreSheet = false
    let onNavigate: (String) -> Void
    
    var body: some View {
        HStack {
            ForEach(NavigationItem.allCases, id: \.self) { item in
                Button(action: {
                    if item == .wiecej {
                        showMoreSheet = true
                    } else {
                        selectedItem = item
                        onNavigate(item.url)
                    }
                }) {
                    VStack(spacing: 4) {
                        Image(systemName: item.icon)
                            .font(.system(size: 20))
                            .foregroundColor(selectedItem == item ? .blue : .gray)
                        
                        Text(item.rawValue)
                            .font(.caption)
                            .foregroundColor(selectedItem == item ? .blue : .gray)
                    }
                }
                .frame(maxWidth: .infinity)
            }
        }
        .padding(.vertical, 8)
        .background(Color(.systemBackground))
        .shadow(color: .black.opacity(0.1), radius: 1, x: 0, y: -1)
        .sheet(isPresented: $showMoreSheet) {
            MoreNavigationSheet(onNavigate: onNavigate)
        }
    }
}

struct MoreNavigationSheet: View {
    let onNavigate: (String) -> Void
    @Environment(\.dismiss) private var dismiss
    
    var body: some View {
        NavigationView {
            List {
                ForEach(MoreNavigationItem.allCases, id: \.self) { item in
                    Button(action: {
                        onNavigate(item.url)
                        dismiss()
                    }) {
                        HStack {
                            Image(systemName: item.icon)
                                .foregroundColor(item == .logout ? .red : .blue)
                                .frame(width: 24, height: 24)
                            
                            Text(item.rawValue)
                                .foregroundColor(item == .logout ? .red : .primary)
                            
                            Spacer()
                        }
                    }
                }
            }
            .navigationTitle("Więcej")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Zamknij") {
                        dismiss()
                    }
                }
            }
        }
    }
}

#Preview {
    BottomNavigationView(
        selectedItem: .constant(.przychody),
        onNavigate: { _ in }
    )
}