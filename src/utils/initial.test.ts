import { expect, test } from "bun:test";

import { initial } from "@/utils/initial";

test("a plain name gives its first letter, upper-cased", () => {
  expect(initial("rent")).toBe("R");
  expect(initial("  Netflix")).toBe("N");
  expect(initial("écoles")).toBe("É");
  expect(initial("écoles")).toBe("É");
});

test("an emoji-first name gives the whole emoji, never half a surrogate pair", () => {
  expect(initial("🚗 Car loan")).toBe("🚗");
  expect(initial("🏥 Mercy")).toBe("🏥");
  expect(initial("❤️ Gift")).toBe("❤️");
});

test("multi-code-point emoji stay whole", () => {
  expect(initial("👨‍👩‍👧 Daycare")).toBe("👨‍👩‍👧");
  expect(initial("🇺🇸 Taxes")).toBe("🇺🇸");
  expect(initial("👍🏽 Tips")).toBe("👍🏽");
  expect(initial("👩🏽‍⚕️ Doctor")).toBe("👩🏽‍⚕️");
  expect(initial("🏴󠁧󠁢󠁳󠁣󠁴󠁿 Trip")).toBe("🏴󠁧󠁢󠁳󠁣󠁴󠁿");
  expect(initial("1️⃣ First")).toBe("1️⃣");
});

test("an empty or only-spaces name gives a question mark", () => {
  expect(initial("")).toBe("?");
  expect(initial("   ")).toBe("?");
});
