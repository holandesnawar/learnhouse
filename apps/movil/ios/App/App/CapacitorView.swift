import SwiftUI
import Capacitor
import WebKit
import StoreKit
import UserNotifications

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
///
/// Siempre en vertical (24/12/2026): al girar el móvil salía la escuela del
/// ordenador, con su barra lateral. Solo gira mientras se está en una clase en
/// directo (`libre`, lo pide la escuela con `girar`). Un vídeo a pantalla
/// completa va en su propia ventana y gira como siempre: para esa, Capacitor
/// (ApplicationDelegateProxy) usa lo que dice el Info.plist, y por eso ahí
/// siguen puestas las tres orientaciones.
class NawarViewController: CAPBridgeViewController {
    var libre = false {
        didSet {
            guard oldValue != libre else { return }
            var vc: UIViewController? = self
            while let actual = vc {
                actual.setNeedsUpdateOfSupportedInterfaceOrientations()
                vc = actual.parent
            }
            view.window?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
            // Al salir de la clase con el móvil tumbado, de vuelta en vertical.
            if !libre {
                view.window?.windowScene?.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait)) { _ in }
            }
        }
    }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        libre ? [.portrait, .landscapeLeft, .landscapeRight] : .portrait
    }

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        config.preferences.isElementFullscreenEnabled = false
        // Imagen dentro de imagen (20/12/2026): un vídeo (las grabaciones, las
        // lecciones) puede seguir en una ventanita al salir de la app. Necesita
        // el modo «audio» en segundo plano (Info.plist).
        config.allowsPictureInPictureMediaPlayback = true
        config.allowsInlineMediaPlayback = true
        return config
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.allowsBackForwardNavigationGestures = true
        webView?.allowsLinkPreview = false
        webView?.scrollView.bounces = false
        webView?.scrollView.alwaysBounceVertical = false
        // Lo nativo propio de la escuela (20/12/2026): ver NawarNativoPlugin.
        bridge?.registerPluginInstance(NawarNativoPlugin())
    }
}

/// Lo nativo propio de la escuela (20/12/2026), sin paquetes de fuera. La web lo
/// llama por su nombre (`registerPlugin('NawarNativo')`, lib/nawar/app.ts); en
/// una app más vieja no existe y la web no hace nada.
/// - `ponerNumero`: el número rojo del icono (mensajes y avisos sin ver).
/// - `pedirValoracion`: la ventanita de Apple para valorar la app. Apple decide
///   si la enseña (como mucho 3 veces al año) y nunca dice si se valoró.
/// - `girar`: deja girar la app (en la clase en directo) o la vuelve a poner en
///   vertical.
@objc(NawarNativoPlugin)
public class NawarNativoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NawarNativoPlugin"
    public let jsName = "NawarNativo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ponerNumero", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pedirValoracion", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "girar", returnType: CAPPluginReturnPromise),
    ]

    @objc func girar(_ call: CAPPluginCall) {
        let libre = call.getBool("libre") ?? false
        DispatchQueue.main.async { [weak self] in
            (self?.bridge?.viewController as? NawarViewController)?.libre = libre
            call.resolve()
        }
    }

    @objc func ponerNumero(_ call: CAPPluginCall) {
        let n = max(0, call.getInt("n") ?? 0)
        UNUserNotificationCenter.current().setBadgeCount(n) { _ in
            call.resolve()
        }
    }

    @objc func pedirValoracion(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let escena = UIApplication.shared.connectedScenes
                .first { $0.activationState == .foregroundActive } as? UIWindowScene
            if let escena = escena {
                SKStoreReviewController.requestReview(in: escena)
            }
            call.resolve()
        }
    }
}
