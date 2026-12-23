import ExpoModulesCore
import UIKit

/**
 Moves VoiceOver's cursor to a native bar button item (paycheck-planner#481).

 Expenses → Sort is a `UIBarButtonItem` (`unstable_headerRightItems`, HAU-868), so it has no
 React ref for App Kit's `returnFocus`, and after the app's Ask sheet closes UIKit leaves the
 cursor nowhere. The item is found by its accessibility label in the visible navigation bars,
 through public API only: the bar's view classes are private and changed in iOS 26 and 27.
 */
public class BarButtonFocusModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BarButtonFocus")

    AsyncFunction("focus") { (label: String) in
      guard UIAccessibility.isVoiceOverRunning else { return }
      let window = UIApplication.shared.connectedScenes
        .compactMap { $0 as? UIWindowScene }
        .first { $0.activationState == .foregroundActive }?
        .keyWindow
      guard let window else { return }
      for bar in Self.navigationBars(in: window) {
        if let target = Self.element(labelled: label, in: bar) ?? Self.item(labelled: label, in: bar) {
          UIAccessibility.post(notification: .layoutChanged, argument: target)
          return
        }
      }
    }.runOnQueue(.main)
  }

  private static func navigationBars(in view: UIView) -> [UINavigationBar] {
    if view.isHidden || view.alpha == 0 { return [] }
    if let bar = view as? UINavigationBar { return [bar] }
    return view.subviews.flatMap { navigationBars(in: $0) }
  }

  private static func element(labelled label: String, in object: NSObject) -> NSObject? {
    if object.accessibilityLabel == label { return object }
    for case let child as NSObject in object.accessibilityElements ?? [] {
      if let found = element(labelled: label, in: child) { return found }
    }
    for child in (object as? UIView)?.subviews ?? [] {
      if let found = element(labelled: label, in: child) { return found }
    }
    return nil
  }

  private static func item(labelled label: String, in bar: UINavigationBar) -> UIBarButtonItem? {
    guard let top = bar.topItem else { return nil }
    let items = (top.rightBarButtonItems ?? []) + top.trailingItemGroups.flatMap { $0.barButtonItems }
    return items.first { ($0.accessibilityLabel ?? $0.title) == label }
  }
}
