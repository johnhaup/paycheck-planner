package __PACKAGE__;

import android.content.Context;
import android.graphics.Canvas;
import android.os.Build;
import android.text.Layout;
import android.text.Spannable;
import android.text.StaticLayout;
import android.text.TextPaint;
import com.facebook.react.uimanager.PixelUtil;
import com.facebook.react.uimanager.ViewDefaults;
import com.facebook.react.views.text.ReactTextView;
import com.facebook.react.views.text.internal.span.ReactAbsoluteSizeSpan;

/**
 * React Native's text view with a draw-time `adjustsFontSizeToFit` that keeps the measured size
 * (paycheck-planner#225).
 *
 * <p>React Native 0.88's view re-fits its text in onDraw with TextLayoutManager.adjustSpannableFontToFit, which
 * scales the font size spans by a ratio on every step of a binary search and truncates them to whole pixels each
 * time, in place, on the spannable it then keeps. The sizes drift down on every step and on every later re-fit
 * (a new size, a fold), so fitted text drew smaller than it measured: about 84 % at font scale 2.0. This view
 * keeps the spans' original sizes and sets each candidate size from them, so a text that fits draws at its full
 * size, and a text that does not draws at the largest whole pixel size that fits. React Native's own re-fit is
 * switched off by keeping its flag false outside the calls that read it.
 */
public class FittedTextView extends ReactTextView {
  private boolean mFit = false;
  private boolean mNeedsFit = false;
  private int mMaxLines = ViewDefaults.NUMBER_OF_LINES;
  private float mMinimumFontSize = Float.NaN;

  // The spannable whose original sizes are recorded below, and its paint size
  private Spannable mBase;
  private int[] mStarts = new int[0];
  private int[] mEnds = new int[0];
  private int[] mFlags = new int[0];
  private int[] mSizes = new int[0];
  private int mLargest;
  private float mBasePaintSize;

  public FittedTextView(Context context) {
    super(context);
  }

  @Override
  public void setAdjustFontSizeToFit(boolean adjustsFontSizeToFit) {
    mFit = adjustsFontSizeToFit;
    mNeedsFit = true;
    super.setAdjustFontSizeToFit(false);
    invalidate();
  }

  // These read React Native's flag: give them the real one so the paint size and ellipsis stay as before
  @Override
  public void setFontSize(float fontSize) {
    super.setAdjustFontSizeToFit(mFit);
    super.setFontSize(fontSize);
    super.setAdjustFontSizeToFit(false);
    mBase = null;
    mNeedsFit = true;
  }

  @Override
  public void updateView() {
    super.setAdjustFontSizeToFit(mFit);
    super.updateView();
    super.setAdjustFontSizeToFit(false);
  }

  @Override
  public void setNumberOfLines(int numberOfLines) {
    super.setNumberOfLines(numberOfLines);
    mMaxLines = numberOfLines == 0 ? ViewDefaults.NUMBER_OF_LINES : numberOfLines;
    mNeedsFit = true;
  }

  @Override
  public void setMinimumFontSize(float minimumFontSize) {
    super.setMinimumFontSize(minimumFontSize);
    mMinimumFontSize = minimumFontSize;
    mNeedsFit = true;
  }

  @Override
  public void setSpanned(Spannable spanned) {
    super.setSpanned(spanned);
    mNeedsFit = true;
  }

  @Override
  protected void onSizeChanged(int w, int h, int oldw, int oldh) {
    super.onSizeChanged(w, h, oldw, oldh);
    if (w != oldw || h != oldh) {
      mNeedsFit = true;
    }
  }

  @Override
  protected void onDraw(Canvas canvas) {
    Spannable spanned = getSpanned();
    if (mFit && mNeedsFit && spanned != null) {
      mNeedsFit = false;
      fit(spanned);
      setText(spanned);
    }
    super.onDraw(canvas);
  }

  private void fit(Spannable text) {
    if (text != mBase) {
      record(text);
    }
    int minimum =
        (int) (Float.isNaN(mMinimumFontSize) ? PixelUtil.toPixelFromDIP(4f) : mMinimumFontSize);
    int width = getWidth() - getCompoundPaddingLeft() - getCompoundPaddingRight();
    int height = getHeight() - getExtendedPaddingTop() - getExtendedPaddingBottom();
    if (mLargest <= minimum || width <= 0) {
      apply(text, mLargest, minimum);
      return;
    }
    // The largest whole pixel size that fits, from the original sizes each time
    int low = minimum;
    int high = mLargest;
    if (fits(text, high, minimum, width, height)) {
      low = high;
    }
    while (low < high) {
      int mid = (low + high + 1) / 2;
      if (fits(text, mid, minimum, width, height)) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    apply(text, low, minimum);
  }

  private void record(Spannable text) {
    ReactAbsoluteSizeSpan[] spans = text.getSpans(0, text.length(), ReactAbsoluteSizeSpan.class);
    mStarts = new int[spans.length];
    mEnds = new int[spans.length];
    mFlags = new int[spans.length];
    mSizes = new int[spans.length];
    mLargest = 0;
    for (int i = 0; i < spans.length; i++) {
      mStarts[i] = text.getSpanStart(spans[i]);
      mEnds[i] = text.getSpanEnd(spans[i]);
      mFlags[i] = text.getSpanFlags(spans[i]);
      mSizes[i] = spans[i].getSize();
      mLargest = Math.max(mLargest, mSizes[i]);
    }
    if (mBase == null || mBasePaintSize <= 0) {
      mBasePaintSize = getPaint().getTextSize();
    }
    mBase = text;
  }

  private void apply(Spannable text, int largest, int minimum) {
    for (ReactAbsoluteSizeSpan span : text.getSpans(0, text.length(), ReactAbsoluteSizeSpan.class)) {
      text.removeSpan(span);
    }
    float ratio = mLargest > 0 ? (float) largest / mLargest : 1f;
    for (int i = 0; i < mSizes.length; i++) {
      int size = largest == mLargest ? mSizes[i] : Math.max(Math.round(mSizes[i] * ratio), minimum);
      text.setSpan(new ReactAbsoluteSizeSpan(size), mStarts[i], mEnds[i], mFlags[i]);
    }
    getPaint().setTextSize(Math.max(mBasePaintSize * ratio, minimum));
  }

  private boolean fits(Spannable text, int largest, int minimum, int width, int height) {
    apply(text, largest, minimum);
    TextPaint paint = getPaint();
    StaticLayout.Builder builder =
        StaticLayout.Builder.obtain(text, 0, text.length(), paint, width)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(0f, 1f)
            .setIncludePad(getIncludeFontPadding())
            .setBreakStrategy(getBreakStrategy())
            .setHyphenationFrequency(getHyphenationFrequency());
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      builder.setUseLineSpacingFromFallbacks(true);
    }
    StaticLayout layout = builder.build();
    if (mMaxLines != ViewDefaults.NUMBER_OF_LINES && layout.getLineCount() > mMaxLines) {
      return false;
    }
    for (int i = 0; i < layout.getLineCount(); i++) {
      if (layout.getLineWidth(i) > width) {
        return false;
      }
    }
    // A pixel of slack: the view's height is the measured layout's, rounded to the pixel grid
    return height <= 0 || layout.getHeight() <= height + 1;
  }
}
