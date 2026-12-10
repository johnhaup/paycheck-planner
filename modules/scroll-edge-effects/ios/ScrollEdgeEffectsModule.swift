import ExpoModulesCore
import UIKit

public class ScrollEdgeEffectsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ScrollEdgeEffects")

    View(NoScrollEdgeEffectsView.self) {}
  }
}

/**
 Hides the iOS 26+ scroll-edge effects (the blur UIKit draws where a scroll view passes under a bar) of the
 scroll view mounted inside it. Paychecks' month chart is a horizontal scroll view drawn over the list; once
 the header collapses it sits under the navigation bar, and UIKit gave it its own top edge effect, a blurred
 band that could stay over the chart after it came back out and then vanish in one frame (#375). The list
 under the bar keeps its own effect.
 */
public final class NoScrollEdgeEffectsView: ExpoView {
  public override func didAddSubview(_ subview: UIView) {
    super.didAddSubview(subview)
    if let scrollView = Self.scrollView(in: subview) {
      Self.setEdgeEffectsHidden(true, on: scrollView)
    }
  }

  // React Native recycles scroll views: one reused elsewhere gets its edge effects back
  public override func willRemoveSubview(_ subview: UIView) {
    if let scrollView = Self.scrollView(in: subview) {
      Self.setEdgeEffectsHidden(false, on: scrollView)
    }
    super.willRemoveSubview(subview)
  }

  // A React Native ScrollView mounts as a component view holding the UIScrollView
  private static func scrollView(in view: UIView) -> UIScrollView? {
    if let scrollView = view as? UIScrollView {
      return scrollView
    }
    return view.subviews.lazy.compactMap { $0 as? UIScrollView }.first
  }

  private static func setEdgeEffectsHidden(_ hidden: Bool, on scrollView: UIScrollView) {
    guard #available(iOS 26.0, *) else { return }
    for effect in [scrollView.topEdgeEffect, scrollView.bottomEdgeEffect, scrollView.leftEdgeEffect, scrollView.rightEdgeEffect] {
      effect.isHidden = hidden
    }
  }
}
