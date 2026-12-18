package expo.modules.themetransition

import android.app.UiModeManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import androidx.core.view.drawToBitmap
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * The in-app theme is a React re-render: every view takes the other palette in the same frame,
 * which reads as a full-screen flash (paycheck-planner#389, #391). `freeze` covers the activity's
 * decor view with a picture of itself; JS then changes the theme and calls `fade`, which dissolves
 * the picture over the re-themed app, as on iOS. Dialogs and bottom sheets are their own windows
 * and are not covered; Settings is a screen inside the activity, so it is.
 */
class ThemeTransitionModule : Module() {
  private var cover: ImageView? = null
  private val handler = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("ThemeTransition")

    AsyncFunction("freeze") {
      val activity = appContext.currentActivity ?: return@AsyncFunction false
      val decor = activity.window?.decorView as? ViewGroup ?: return@AsyncFunction false
      if (!decor.isLaidOut || decor.width == 0 || decor.height == 0) return@AsyncFunction false
      val bitmap = try {
        decor.drawToBitmap()
      } catch (e: Exception) {
        return@AsyncFunction false
      }
      cover?.let { (it.parent as? ViewGroup)?.removeView(it) }
      val snapshot = ImageView(activity).apply {
        setImageBitmap(bitmap)
        scaleType = ImageView.ScaleType.FIT_XY
        // Touches go through to the app; TalkBack never lands on it
        isClickable = false
        isFocusable = false
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      }
      decor.addView(
        snapshot,
        ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
      )
      cover = snapshot
      // Never left on screen if JS does not come back
      handler.postDelayed({ if (cover === snapshot) dissolve(180) }, 1000)
      true
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("fade") { milliseconds: Double ->
      dissolve(milliseconds.toLong())
    }.runOnQueue(Queues.MAIN)

    // Settings → Appearance for native chrome (alerts, pickers). AppCompat's
    // setDefaultNightMode, which Appearance.setColorScheme calls, only patches the Activity's
    // resources in place, so the next configuration the system sends can put the phone's scheme
    // back after a cold start (paycheck-planner#415). On Android 12+ the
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

    OnDestroy {
      handler.removeCallbacksAndMessages(null)
    }
  }

  private fun dissolve(milliseconds: Long) {
    val snapshot = cover ?: return
    cover = null
    snapshot.animate()
      .alpha(0f)
      .setDuration(milliseconds)
      .withEndAction { (snapshot.parent as? ViewGroup)?.removeView(snapshot) }
      .start()
  }
}
