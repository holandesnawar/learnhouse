import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        NawarViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// El marco de la escuela (18/12/2026). Lo único que añade a Capacitor:
/// deslizar desde el borde izquierdo vuelve a la página de antes (y desde el
/// derecho, a la siguiente), como en cualquier app de iPhone. La escuela usa
/// `history.pushState`, que WKWebView también cuenta para este gesto.
class NawarViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.allowsBackForwardNavigationGestures = true
    }
}
