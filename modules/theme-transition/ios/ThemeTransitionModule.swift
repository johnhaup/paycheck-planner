import ExpoModulesCore
import UIKit

/**
 The in-app theme is a React re-render: every view takes the other palette in
 the same frame, which read as a full-screen flash (paycheck-planner#389).
 `freeze` covers the key window (sheets and their dimmed background included)
 with a snapshot of itself; JS then changes the theme and calls `fade`, which
 dissolves the snapshot over the re-themed app, as iOS does when the system
 appearance changes. A fade, so it plays under Reduce Motion too.
 */
public class ThemeTransitionModule: Module {
  private var cover: UIView?

  public func definition() -> ModuleDefinition {
    Name("ThemeTransition")

    AsyncFunction("freeze") { () -> Bool in
      let windows = UIApplication.shared.connectedScenes
        .compactMap { $0 as? UIWindowScene }
        .flatMap { $0.windows }
      guard let window = windows.first(where: { $0.isKeyWindow }) ?? windows.first,
            let snapshot = window.snapshotView(afterScreenUpdates: false) else { return false }
      self.cover?.removeFromSuperview()
      snapshot.frame = window.bounds
      snapshot.isUserInteractionEnabled = false
      window.addSubview(snapshot)
      self.cover = snapshot
      // Never left on screen if JS does not come back
      DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self, weak snapshot] in
        if let snapshot, snapshot === self?.cover { self?.dissolve(seconds: 0.18) }
      }
      return true
    }.runOnQueue(.main)

    AsyncFunction("fade") { (milliseconds: Double) in
      self.dissolve(seconds: milliseconds / 1000)
    }.runOnQueue(.main)
  }

  private func dissolve(seconds: Double) {
    guard let snapshot = cover else { return }
    cover = nil
    UIView.animate(
      withDuration: seconds,
      delay: 0,
      options: [.curveEaseInOut, .allowUserInteraction],
      animations: { snapshot.alpha = 0 },
      completion: { _ in snapshot.removeFromSuperview() }
    )
  }
}
