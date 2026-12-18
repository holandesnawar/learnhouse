import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        NawarViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// El marco de la escuela (18/12/2026). Lo que añade a Capacitor:
/// - deslizar desde el borde izquierdo vuelve a la página de antes (y desde el
///   derecho, a la siguiente), como en cualquier app de iPhone. La escuela usa
///   `history.pushState`, que WKWebView también cuenta para este gesto;
/// - sin el rebote de una web al llegar arriba o abajo del todo (las listas que
///   se desplazan por dentro siguen con el suyo);
/// - mantener el dedo en un enlace no abre la vista previa de Safari.
class NawarViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.allowsBackForwardNavigationGestures = true
        webView?.allowsLinkPreview = false
        webView?.scrollView.bounces = false
        webView?.scrollView.alwaysBounceVertical = false
    }
}
