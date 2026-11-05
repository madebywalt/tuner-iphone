import UIKit
import AVFoundation
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        configureAudio()
        // A tuner on a music stand shouldn't dim and lock mid-song.
        application.isIdleTimerDisabled = true
        return true
    }

    /// Mic in, sound out of the main speaker (not the earpiece), and keep playing
    /// with the ringer switch on silent. Other apps' audio (a backing track) keeps going.
    private func configureAudio() {
        // Activating a session can block, so do it off the main thread (Xcode flags it otherwise).
        DispatchQueue.global(qos: .userInitiated).async {
            let session = AVAudioSession.sharedInstance()
            do {
                try session.setCategory(.playAndRecord, mode: .measurement,
                                        options: [.defaultToSpeaker, .allowBluetoothA2DP, .mixWithOthers])
                try session.setActive(true)
            } catch {
                print("Tuner audio session: \(error)")
            }
        }
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        configureAudio()
        application.isIdleTimerDisabled = true
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}
