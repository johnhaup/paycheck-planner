package expo.modules.themetransition

import android.app.UiModeManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ThemeTransitionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThemeTransition")

    // Settings → Appearance for native chrome (alerts, pickers, the launch splash). AppCompat's
    // setDefaultNightMode, which Appearance.setColorScheme calls, only patches the Activity's
    // resources in place, so the next configuration the system sends can put the phone's scheme
    // back, and the splash is drawn before any JS runs (paycheck-planner#415). On Android 12+ the
    // system keeps a per-app night mode: it gives the app a real configuration in that scheme,
    // remembers it across launches and applies it before the first frame. No-op below 12.
    Function("setAppNightMode") { mode: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function
      val context = appContext.reactContext ?: return@Function
      val uiModeManager = context.getSystemService(UiModeManager::class.java) ?: return@Function
      uiModeManager.setApplicationNightMode(
        when (mode) {
          "dark" -> UiModeManager.MODE_NIGHT_YES
          "light" -> UiModeManager.MODE_NIGHT_NO
          else -> UiModeManager.MODE_NIGHT_AUTO // System: follow the phone
        }
      )
    }
  }
}
