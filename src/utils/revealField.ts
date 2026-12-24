import type { ScrollViewInstance, TextInputInstance } from "react-native";

/** Room kept above a revealed field for its label */
const LABEL_ROOM = 40;

/**
 * Scrolls a field that sits above the scroll view's visible top (off screen or behind a see-through
 * header of `topInset`) down to just under that top. The keyboard-aware scroll view only follows a
 * field when it gains focus, and counts one behind the header as visible (#505).
 */
export function revealField(scroll: ScrollViewInstance, input: TextInputInstance, topInset: number) {
  const content = scroll.getInnerViewRef();
  if (!content) return;
  input.measureLayout(content, (_x, contentY) => {
    input.measureInWindow((_ix, inputY) => {
      scroll.measureInWindow((_sx, scrollY) => {
        const top = scrollY + topInset + LABEL_ROOM;
        if (inputY >= top) return;
        scroll.scrollTo({ y: Math.max(contentY - topInset - LABEL_ROOM, -topInset), animated: true });
      });
    });
  });
}
