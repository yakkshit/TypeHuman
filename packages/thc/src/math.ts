/**
 * Built-in exact & scientific math helpers for TypeHuman (.th).
 * Includes dimension/domain checks so bugs fail loudly instead of returning NaN.
 */
export const TH_MATH = {
  PI: Math.PI,
  TAU: Math.PI * 2,
  INF: Infinity,

  sum(arr: number[]): number {
    if (!Array.isArray(arr)) {
      throw new TypeError("∑ / sum() expects an array of numbers.");
    }
    let total = 0;
    for (let i = 0; i < arr.length; i++) {
      total += arr[i];
    }
    return total;
  },

  sqrt(x: number): number {
    if (x < 0) {
      throw new RangeError(`√ / sqrt() received negative number (${x}).`);
    }
    return Math.sqrt(x);
  },

  dot(a: number[], b: number[]): number {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      throw new TypeError("dot() expects two number arrays.");
    }
    if (a.length !== b.length) {
      throw new RangeError(
        `Vector dimension mismatch in dot(): ${a.length} vs ${b.length}.`
      );
    }
    let total = 0;
    for (let i = 0; i < a.length; i++) {
      total += a[i] * b[i];
    }
    return total;
  },

  /** Numeric definite integral via Composite Simpson's rule (n = 1000). */
  integrate(fn: (x: number) => number, a: number, b: number): number {
    if (typeof fn !== "function") {
      throw new TypeError("∫ / integrate() expects a function as first argument.");
    }
    if (a === b) return 0;
    if (a > b) return -TH_MATH.integrate(fn, b, a);

    const n = 1000;
    const h = (b - a) / n;
    let total = fn(a) + fn(b);
    for (let i = 1; i < n; i++) {
      const coeff = i % 2 === 0 ? 2 : 4;
      total += coeff * fn(a + i * h);
    }
    return (total * h) / 3;
  },

  /** Numeric derivative via central difference. */
  deriv(fn: (x: number) => number, x: number): number {
    if (typeof fn !== "function") {
      throw new TypeError("∂ / deriv() expects a function as first argument.");
    }
    const h = 1e-6;
    return (fn(x + h) - fn(x - h)) / (2 * h);
  }
};
