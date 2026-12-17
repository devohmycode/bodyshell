export function summary(values) {
  if (!values.length || !values.every(Number.isFinite)) throw new Error("Expected finite samples");
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return {
    median: (sorted[Math.floor(half)] + sorted[Math.ceil(half) - 1]) / 2,
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
}
