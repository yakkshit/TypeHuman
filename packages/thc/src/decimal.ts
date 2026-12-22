/**
 * Exact base-10 Decimal arithmetic backed by BigInt scaled integers.
 * Eliminates IEEE-754 floating-point drift (e.g., 0.1 + 0.2 === 0.3).
 */
export class Decimal {
  readonly coeff: bigint;
  readonly scale: number;

  constructor(value: string | number | bigint | Decimal) {
    if (value instanceof Decimal) {
      this.coeff = value.coeff;
      this.scale = value.scale;
      return;
    }
    if (typeof value === "bigint") {
      this.coeff = value;
      this.scale = 0;
      return;
    }
    const str = String(value).trim();
    if (!/^-?\d+(\.\d+)?$/.test(str)) {
      throw new Error(`Invalid decimal value: "${str}"`);
    }
    const dot = str.indexOf(".");
    if (dot === -1) {
      this.coeff = BigInt(str);
      this.scale = 0;
    } else {
      this.scale = str.length - dot - 1;
      this.coeff = BigInt(str.slice(0, dot) + str.slice(dot + 1));
    }
  }

  private static align(a: Decimal, b: Decimal): [bigint, bigint, number] {
    const scale = Math.max(a.scale, b.scale);
    const ca = a.coeff * 10n ** BigInt(scale - a.scale);
    const cb = b.coeff * 10n ** BigInt(scale - b.scale);
    return [ca, cb, scale];
  }

  private static fromScaled(coeff: bigint, scale: number): Decimal {
    if (scale === 0) return new Decimal(coeff);
    const neg = coeff < 0n;
    const abs = neg ? -coeff : coeff;
    const raw = abs.toString().padStart(scale + 1, "0");
    const intPart = raw.slice(0, raw.length - scale);
    const fracPart = raw.slice(raw.length - scale).replace(/0+$/, "");
    const formatted = `${neg ? "-" : ""}${intPart}${fracPart ? `.${fracPart}` : ""}`;
    return new Decimal(formatted);
  }

  add(other: string | number | Decimal): Decimal {
    const [ca, cb, scale] = Decimal.align(this, new Decimal(other));
    return Decimal.fromScaled(ca + cb, scale);
  }

  sub(other: string | number | Decimal): Decimal {
    const [ca, cb, scale] = Decimal.align(this, new Decimal(other));
    return Decimal.fromScaled(ca - cb, scale);
  }

  mul(other: string | number | Decimal): Decimal {
    const b = new Decimal(other);
    return Decimal.fromScaled(this.coeff * b.coeff, this.scale + b.scale);
  }

  div(other: string | number | Decimal, precision = 12): Decimal {
    const b = new Decimal(other);
    if (b.coeff === 0n) {
      throw new RangeError("Division by zero in Decimal.div().");
    }
    const scaleFactor = 10n ** BigInt(precision + b.scale);
    const num = this.coeff * scaleFactor;
    const quotient = num / b.coeff;
    return Decimal.fromScaled(quotient, this.scale + precision);
  }

  eq(other: string | number | Decimal): boolean {
    const [ca, cb] = Decimal.align(this, new Decimal(other));
    return ca === cb;
  }

  toString(): string {
    return Decimal.fromScaled(this.coeff, this.scale).formatRaw();
  }

  private formatRaw(): string {
    if (this.scale === 0) return this.coeff.toString();
    const neg = this.coeff < 0n;
    const abs = neg ? -this.coeff : this.coeff;
    const raw = abs.toString().padStart(this.scale + 1, "0");
    const intPart = raw.slice(0, raw.length - this.scale);
    const fracPart = raw.slice(raw.length - this.scale);
    return `${neg ? "-" : ""}${intPart}.${fracPart}`;
  }
}

export function dec(value: string | number | bigint | Decimal): Decimal {
  return new Decimal(value);
}
