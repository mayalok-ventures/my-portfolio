/**
 * Critically damped SmoothDamp & minimum-jerk motion primitives (zero overshoot, dt-clamped).
 * Analytical formulation from Game Programming Gems 4 (Lowe / Unity SmoothDamp).
 */
export class SmoothDamp1D {
  public value: number;
  public target: number;
  public velocity = 0;
  public smoothTime: number;

  constructor(initial = 0, smoothTime = 0.085) {
    this.value = initial;
    this.target = initial;
    this.smoothTime = Math.max(0.004, smoothTime);
  }

  public set(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  public step(dt: number, smoothTimeOverride?: number, maxSpeed = Infinity): number {
    const safeDt = Math.min(Math.max(dt, 0.0001), 0.05);
    const st = Math.max(0.004, smoothTimeOverride ?? this.smoothTime);
    const omega = 2.0 / st;
    const x = omega * safeDt;
    const exp = 1.0 / (1.0 + x + 0.48 * x * x + 0.235 * x * x * x);

    let change = this.value - this.target;
    const originalTo = this.target;

    const maxChange = maxSpeed * st;
    if (Number.isFinite(maxChange)) {
      change = Math.max(-maxChange, Math.min(maxChange, change));
    }

    const tempTarget = this.value - change;
    const temp = (this.velocity + omega * change) * safeDt;
    this.velocity = (this.velocity - omega * temp) * exp;
    let output = tempTarget + (change + temp) * exp;

    // Prevent overshoot past original target
    if ((originalTo - this.value > 0) === (output > originalTo)) {
      output = originalTo;
      this.velocity = (output - originalTo) / safeDt;
    }

    this.value = output;
    return output;
  }
}

export class SmoothDamp3D {
  public readonly x: SmoothDamp1D;
  public readonly y: SmoothDamp1D;
  public readonly z: SmoothDamp1D;

  constructor(x = 0, y = 0, z = 0, smoothTime = 0.085) {
    this.x = new SmoothDamp1D(x, smoothTime);
    this.y = new SmoothDamp1D(y, smoothTime);
    this.z = new SmoothDamp1D(z, smoothTime);
  }

  public setTarget(tx: number, ty: number, tz: number): void {
    this.x.target = tx;
    this.y.target = ty;
    this.z.target = tz;
  }

  public set(x: number, y: number, z: number): void {
    this.x.set(x);
    this.y.set(y);
    this.z.set(z);
  }

  public step(dt: number, smoothTimeOverride?: number): { x: number; y: number; z: number } {
    return {
      x: this.x.step(dt, smoothTimeOverride),
      y: this.y.step(dt, smoothTimeOverride),
      z: this.z.step(dt, smoothTimeOverride),
    };
  }
}

/** Legacy second-order spring retained for compatibility where needed */
export class Spring1D {
  public value: number;
  public target: number;
  public velocity = 0;
  public stiffness: number;
  public damping: number;

  constructor(initial = 0, stiffness = 140, damping = 18) {
    this.value = initial;
    this.target = initial;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  public set(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  public step(dt: number): number {
    const safeDt = Math.min(Math.max(dt, 0.0001), 0.05);
    const force = (this.target - this.value) * this.stiffness;
    const accel = force - this.velocity * this.damping;
    this.velocity += accel * safeDt;
    this.value += this.velocity * safeDt;
    return this.value;
  }
}

/** Minimum-jerk trajectory: zero velocity & zero acceleration at endpoints */
export function minimumJerk(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c3 = c * c * c;
  return c3 * (10 + c * (-15 + 6 * c));
}

export function easeInCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c;
}

export function easeOutCubic(t: number): number {
  const c = 1 - Math.max(0, Math.min(1, t));
  return 1 - c * c * c;
}

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
