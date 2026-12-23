/**
 * Built-in exact & scientific math helpers for TypeHuman (.th).
 * Includes dimension/domain checks so bugs fail loudly instead of returning NaN.
 */
function assertDenseNumberArray(arr: unknown, fnName: string): asserts arr is number[] {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fnName} expects an array of numbers.`);
  }
  for (let i = 0; i < arr.length; i++) {
    if (!(i in arr) || typeof arr[i] !== "number" || Number.isNaN(arr[i])) {
      throw new TypeError(
        `${fnName} received empty or non-numeric element at index ${i}.`
      );
    }
  }
}

function assertMatrix(m: unknown, fnName: string): asserts m is number[][] {
  if (!Array.isArray(m) || m.length === 0) {
    throw new TypeError(`${fnName} expects a non-empty 2D matrix (e.g. [[1, 2], [3, 4]]).`);
  }
  const cols = Array.isArray(m[0]) ? m[0].length : -1;
  if (cols <= 0) {
    throw new TypeError(`${fnName} expects non-empty matrix rows.`);
  }
  for (let r = 0; r < m.length; r++) {
    if (!(r in m) || !Array.isArray(m[r]) || m[r].length !== cols) {
      throw new TypeError(`${fnName} row ${r} must have length ${cols}.`);
    }
    assertDenseNumberArray(m[r], `${fnName}[${r}]`);
  }
}

export const TH_MATH = {
  PI: Math.PI,
  TAU: Math.PI * 2,
  INF: Infinity,

  sum(arr: number[]): number {
    assertDenseNumberArray(arr, "∑ / sum()");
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
    assertDenseNumberArray(a, "dot()");
    assertDenseNumberArray(b, "dot()");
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

  matrix: Object.assign(
    (data: number[][]) => {
      assertMatrix(data, "matrix()");
      return {
        data,
        mul: (other: number[][] | { data: number[][] }) => {
          const b = Array.isArray(other) ? other : other.data;
          return TH_MATH.matrix.mul(data, b);
        },
        add: (other: number[][] | { data: number[][] }) => {
          const b = Array.isArray(other) ? other : other.data;
          return TH_MATH.matrix.add(data, b);
        },
        transpose: () => TH_MATH.matrix.transpose(data),
        det: () => TH_MATH.matrix.det(data),
        toArray: () => data.map((r) => [...r])
      };
    },
    {
      mul(a: number[][], b: number[][]): number[][] {
      assertMatrix(a, "matrix.mul(A, B)");
      assertMatrix(b, "matrix.mul(A, B)");
      if (a[0].length !== b.length) {
        throw new RangeError(
          `Matrix dimension mismatch in matrix.mul(): (${a.length}x${a[0].length}) * (${b.length}x${b[0].length}).`
        );
      }
      const out: number[][] = [];
      for (let i = 0; i < a.length; i++) {
        const row: number[] = [];
        for (let j = 0; j < b[0].length; j++) {
          let acc = 0;
          for (let k = 0; k < b.length; k++) {
            acc += a[i][k] * b[k][j];
          }
          row.push(acc);
        }
        out.push(row);
      }
      return out;
    },

    add(a: number[][], b: number[][]): number[][] {
      assertMatrix(a, "matrix.add(A, B)");
      assertMatrix(b, "matrix.add(A, B)");
      if (a.length !== b.length || a[0].length !== b[0].length) {
        throw new RangeError(
          `Matrix dimension mismatch in matrix.add(): (${a.length}x${a[0].length}) + (${b.length}x${b[0].length}).`
        );
      }
      return a.map((row, i) => row.map((v, j) => v + b[i][j]));
    },

    transpose(a: number[][]): number[][] {
      assertMatrix(a, "matrix.transpose(A)");
      return a[0].map((_, j) => a.map((row) => row[j]));
    },

    identity(n: number): number[][] {
      if (!Number.isInteger(n) || n <= 0) {
        throw new RangeError("matrix.identity(n) requires a positive integer.");
      }
      return Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
      );
    },

    det(a: number[][]): number {
      assertMatrix(a, "matrix.det(A)");
      const n = a.length;
      if (a[0].length !== n) {
        throw new RangeError(`matrix.det(A) requires a square matrix (got ${n}x${a[0].length}).`);
      }
      if (n === 1) return a[0][0];
      if (n === 2) return a[0][0] * a[1][1] - a[0][1] * a[1][0];
      let total = 0;
      for (let col = 0; col < n; col++) {
        const sub = a.slice(1).map((row) => row.filter((_, c) => c !== col));
        total += (col % 2 === 0 ? 1 : -1) * a[0][col] * TH_MATH.matrix.det(sub);
      }
      return total;
    }
  }),

  matmul(a: number[][], b: number[][]): number[][] {
    return TH_MATH.matrix.mul(a, b);
  },

  add(a: unknown, b: unknown): unknown {
    if (typeof a === "number" && typeof b === "number") return a + b;
    if (typeof a === "string" || typeof b === "string") return String(a) + String(b);
    if (Array.isArray(a) && Array.isArray(b)) {
      if (Array.isArray(a[0]) && Array.isArray(b[0])) {
        return TH_MATH.matrix.add(a as number[][], b as number[][]);
      }
      assertDenseNumberArray(a, "Vector +");
      assertDenseNumberArray(b, "Vector +");
      if (a.length !== b.length) {
        throw new RangeError(`Vector dimension mismatch in +: ${a.length} vs ${b.length}.`);
      }
      return a.map((v, i) => v + b[i]);
    }
    return (a as number) + (b as number);
  },

  sub(a: unknown, b: unknown): unknown {
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (Array.isArray(a[0]) && Array.isArray(b[0])) {
        assertMatrix(a, "Matrix -");
        assertMatrix(b, "Matrix -");
        if (a.length !== b.length || a[0].length !== b[0].length) {
          throw new RangeError(
            `Matrix dimension mismatch in -: (${a.length}x${a[0].length}) - (${b.length}x${b[0].length}).`
          );
        }
        return a.map((row, i) => row.map((v, j) => v - b[i][j]));
      }
      assertDenseNumberArray(a, "Vector -");
      assertDenseNumberArray(b, "Vector -");
      if (a.length !== b.length) {
        throw new RangeError(`Vector dimension mismatch in -: ${a.length} vs ${b.length}.`);
      }
      return a.map((v, i) => v - b[i]);
    }
    return (a as number) - (b as number);
  },

  mul(a: unknown, b: unknown): unknown {
    if (typeof a === "number" && typeof b === "number") return a * b;
    // Scalar * Matrix or Vector
    if (typeof a === "number" && Array.isArray(b)) {
      if (Array.isArray(b[0])) {
        assertMatrix(b, "Scalar * Matrix");
        return b.map((row) => row.map((v) => a * v));
      }
      assertDenseNumberArray(b, "Scalar * Vector");
      return b.map((v) => a * v);
    }
    if (Array.isArray(a) && typeof b === "number") {
      return TH_MATH.mul(b, a);
    }
    // Matrix * Matrix or Vector * Vector (dot product)
    if (Array.isArray(a) && Array.isArray(b)) {
      if (Array.isArray(a[0]) && Array.isArray(b[0])) {
        return TH_MATH.matrix.mul(a as number[][], b as number[][]);
      }
      return TH_MATH.dot(a as number[], b as number[]);
    }
    return (a as number) * (b as number);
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
