export const MIN_SIZE = 10;
export const MAX_SIZE = 100;
export const MAX_VALUE = 999;

export function clampSize(n: number): number {
  if (!Number.isFinite(n)) return MIN_SIZE;
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(n)));
}

export function makeRandom(size: number, rand: () => number = Math.random): number[] {
  return Array.from({ length: clampSize(size) }, () => 1 + Math.floor(rand() * 100));
}

export type ParseResult = { ok: true; data: number[] } | { ok: false; error: string };

/** Parses "5, 3, 9" (Arabic-Indic digits and Arabic comma are accepted). */
export function parseCustom(text: string): ParseResult {
  const normalized = text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  const parts = normalized.split(/[\s,،;]+/).filter(Boolean);
  if (parts.length === 0) return { ok: false, error: 'أدخل رقمًا واحدًا على الأقل.' };
  if (parts.length > MAX_SIZE) return { ok: false, error: `الحد الأقصى ${MAX_SIZE} عنصر.` };
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isInteger(n) || n < 1 || n > MAX_VALUE))
    return { ok: false, error: `استخدم أعدادًا صحيحة بين 1 و ${MAX_VALUE} مفصولة بفواصل.` };
  return { ok: true, data: nums };
}
