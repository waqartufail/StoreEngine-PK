import SwiftUI
import SafariServices
import UIKit

@main struct BuildzyApp: App {
    @UIApplicationDelegateAdaptor(NativeNotifications.self) var notifications
    var body: some Scene { WindowGroup { LaunchView() } }
}

private struct BrowserTarget: Identifiable {
    let url: URL
    var id: String { url.absoluteString }
}

private struct SecureBrowser: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> SFSafariViewController {
        let controller = SFSafariViewController(url: url)
        controller.preferredControlTintColor = UIColor(red: 0.09, green: 0.15, blue: 0.33, alpha: 1)
        return controller
    }
    func updateUIViewController(_ uiViewController: SFSafariViewController, context: Context) {}
}

struct LaunchView: View {
    @AppStorage("buildzyStoreSlug") private var slug = ""
    @State private var target: BrowserTarget?
    @State private var errorMessage = ""
    @State private var pairingCode = ""
    @State private var pairingMessage = ""
    @Environment(\.openURL) private var openURL
    private var merchant: Bool { Bundle.main.object(forInfoDictionaryKey: "BUILDZY_ROLE") as? String == "merchant" }
    private func makeURL() -> URL? {
        let environment = Bundle.main.object(forInfoDictionaryKey: "BUILDZY_ENVIRONMENT") as? String ?? ""
        let approved = ["dev":"https://storeengine-dev-web.pages.dev", "qa":"https://storeengine-qa-web.pages.dev", "production":"https://storeenginepk.pages.dev"]
        guard let origin = approved[environment], var parts = URLComponents(string: origin) else { errorMessage = "Application environment unavailable."; return nil }
        if merchant { parts.path = "/admin.html" }
        else {
            let name = slug.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            guard name.range(of: "^[a-z0-9-]{1,100}$", options: .regularExpression) != nil else { errorMessage = "Enter a valid store link name."; return nil }
            parts.path = "/"; parts.queryItems = [URLQueryItem(name: "store", value: name)]
        }
        errorMessage = ""; return parts.url
    }
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    Image(systemName: "storefront.fill").font(.system(size: 54)).foregroundStyle(.indigo)
                    Text(merchant ? "Buildzy Merchant" : "Buildzy Shopping").font(.largeTitle.bold())
                    Text(merchant ? "Manage your live store securely." : "Enter the store link name supplied by your merchant.")
                    if !merchant { TextField("Store link name", text: $slug).textInputAutocapitalization(.never).autocorrectionDisabled().textFieldStyle(.roundedBorder) }
                    Button(merchant ? "Open merchant workspace" : "Open store") {
                        if let url = makeURL() { target = BrowserTarget(url: url) }
                    }.buttonStyle(.borderedProminent).controlSize(.large)
                    Button("Open in Safari") { if let url = makeURL() { openURL(url) } }
                    Button("Enable native notifications / get pairing code") { NativeNotifications.requestPermission() }
                    if !pairingCode.isEmpty { Text(pairingCode).font(.system(.body, design: .monospaced)).textSelection(.enabled); Button("Copy pairing code") { UIPasteboard.general.string = pairingCode } }
                    if !pairingMessage.isEmpty { Text(pairingMessage).font(.footnote) }
                    if !errorMessage.isEmpty { Text(errorMessage).foregroundStyle(.red).accessibilityLabel(errorMessage) }
                    Text("Live connection required. Authentication and checkout use the secure browser.").font(.footnote).foregroundStyle(.secondary)
                }.frame(maxWidth: 500, alignment: .leading).padding(28)
            }.navigationTitle("Buildzy").navigationBarTitleDisplayMode(.inline)
        }.sheet(item: $target) { SecureBrowser(url: $0.url).ignoresSafeArea() }
        .onReceive(NotificationCenter.default.publisher(for: .buildzyPairCode)) { event in if let code = event.object as? String { pairingCode = code; pairingMessage = "Paste this code into your signed-in Buildzy notification settings within 10 minutes." } }
        .onReceive(NotificationCenter.default.publisher(for: .buildzyPairError)) { event in pairingMessage = event.object as? String ?? "Notification pairing unavailable." }
    }
}
