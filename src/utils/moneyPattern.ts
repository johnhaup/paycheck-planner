// Hermes lacks formatToParts on iOS. Sample the same formatter that draws resting text.
export function readMoneyPattern(format: (amount: number) => string) {
  const digits = Array.from({ length: 10 }, (_, d) => format(d).match(/\p{Nd}/u)![0]);
  const sample = format(1234567.89);
  const [prefix, body, suffix] = sample.split(/(\p{Nd}.*\p{Nd})/u);
  const [negPrefix, , negSuffix] = format(-1234567.89).split(/(\p{Nd}.*\p{Nd})/u);
  const fraction = body.match(/\p{Nd}/gu)!.length - 7;
  const separators = body.match(/\P{Nd}+/gu) ?? [];
  const decimal = fraction ? separators.pop()! : "";
  const group = separators[0] ?? "";
  const integer = decimal ? body.split(decimal)[0] : body;
  const groups = group ? integer.split(group) : [integer];
  const primary = groups[groups.length - 1].length;
  const secondary = groups.length > 2 ? groups[groups.length - 2].length : primary;
  const minGroup = format(1234).split(/(\p{Nd}.*\p{Nd})/u)[1].includes(group) ? 1 : 2;
  return { prefix, suffix, negPrefix, negSuffix, digits, fraction, decimal, group,
    primary, secondary, minGroup, rtl: /[\u200F\u061C]/.test(sample) };
}

export type MoneyPattern = ReturnType<typeof readMoneyPattern>;

export function formatParts(amount: number, p: MoneyPattern) {
  "worklet";
  const scale = 10 ** p.fraction;
  const rounded = Math.round(Math.abs(amount) * scale);
  const negative = amount < 0 && rounded !== 0;
  const integer = String(Math.floor(rounded / scale));
  let whole = negative ? p.negPrefix : p.prefix;
  for (let i = 0; i < integer.length; i++) {
    const remaining = integer.length - i;
    if (i && integer.length >= p.primary + p.minGroup && remaining >= p.primary &&
        (remaining - p.primary) % p.secondary === 0) {
      whole += p.group;
    }
    whole += p.digits[Number(integer[i])];
  }
  const suffix = negative ? p.negSuffix : p.suffix;
  if (!p.fraction) return { whole: whole + suffix, cents: "" };
  let cents = p.decimal;
  for (const digit of String(rounded % scale).padStart(p.fraction, "0")) {
    cents += p.digits[Number(digit)];
  }
  return { whole, cents: cents + suffix };
}

export function formatWithPattern(amount: number, pattern: MoneyPattern) {
  "worklet";
  const { whole, cents } = formatParts(amount, pattern);
  return whole + cents;
}
