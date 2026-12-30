import { expect, test } from "bun:test";
import { minuteOfDay, scheduledTheme } from "@/utils/themeSchedule";

const at = (hour: number, minute: number) => new Date(2027, 0, 4, hour, minute, 59);

test("scheduled appearance switches at each chosen local minute", () => {
  const schedule = { light: 435, dark: 1170 };
  expect(minuteOfDay(at(7, 15))).toBe(435);
  expect(scheduledTheme(schedule, at(7, 14))).toBe("dark");
  expect(scheduledTheme(schedule, at(7, 15))).toBe("light");
  expect(scheduledTheme(schedule, at(19, 29))).toBe("light");
  expect(scheduledTheme(schedule, at(19, 30))).toBe("dark");
  expect(scheduledTheme(schedule, at(0, 0))).toBe("dark");
});

test("light can run through midnight or start at midnight", () => {
  const nightShift = { light: 1200, dark: 360 };
  expect(scheduledTheme(nightShift, at(19, 59))).toBe("dark");
  expect(scheduledTheme(nightShift, at(20, 0))).toBe("light");
  expect(scheduledTheme(nightShift, at(0, 0))).toBe("light");
  expect(scheduledTheme(nightShift, at(6, 0))).toBe("dark");
  expect(scheduledTheme({ light: 0, dark: 1 }, at(0, 0))).toBe("light");
  expect(scheduledTheme({ light: 1, dark: 0 }, at(0, 0))).toBe("dark");
});
