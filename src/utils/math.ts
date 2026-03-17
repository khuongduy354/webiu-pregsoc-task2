export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function toPercent(value: number): number {
  return Math.round(clamp01(value) * 100);
}

export function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function daysSince(dateIso: string | null): number {
  if (!dateIso) {
    return 3650;
  }
  const ts = Date.parse(dateIso);
  if (!Number.isFinite(ts)) {
    return 3650;
  }
  return Math.max(0, Math.floor((Date.now() - ts) / (1000 * 60 * 60 * 24)));
}
