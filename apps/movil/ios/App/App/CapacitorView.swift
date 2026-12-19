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
///
/// Y sin la pantalla completa «de elemento» de WebKit (19/12/2026): con la app
/// en SwiftUI, al sacar la página a su ventana de pantalla completa UIKit lanza
/// una excepción y la app se cierra (pasó viendo una grabación). Capacitor la
/// enciende; aquí se apaga y los vídeos usan el reproductor del iPhone.
class NawarViewController: CAPBridgeViewController {
    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        config.preferences.isElementFullscreenEnabled = false
        return config
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.allowsBackForwardNavigationGestures = true
        webView?.allowsLinkPreview = false
        webView?.scrollView.bounces = false
        webView?.scrollView.alwaysBounceVertical = false
    }
}
