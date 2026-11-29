package __PACKAGE__

import com.facebook.react.ReactPackage
import com.facebook.react.ViewManagerOnDemandReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.views.text.ReactTextView
import com.facebook.react.views.text.ReactTextViewManager

/** React Native's text view manager, making [FittedTextView]s (paycheck-planner#225). */
class FittedTextViewManager : ReactTextViewManager() {
  override fun createViewInstance(context: ThemedReactContext): ReactTextView = FittedTextView(context)
}

/**
 * Provides "RCTText" ahead of React Native's MainReactPackage: the new architecture asks the packages for a view
 * manager in order and takes the first, so this package goes first in MainApplication's list.
 */
class FittedTextPackage : ReactPackage, ViewManagerOnDemandReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> = emptyList()

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()

  override fun getViewManagerNames(reactContext: ReactApplicationContext): Collection<String> =
      listOf(ReactTextViewManager.REACT_CLASS)

  override fun createViewManager(
      reactContext: ReactApplicationContext,
      viewManagerName: String,
  ): ViewManager<in Nothing, in Nothing>? =
      if (viewManagerName == ReactTextViewManager.REACT_CLASS) FittedTextViewManager() else null
}
