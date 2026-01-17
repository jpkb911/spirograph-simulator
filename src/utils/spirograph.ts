export class SpirographCalculator {
  // Calculate the coordinates of a point on the spirograph trajectory
  static calculatePoint(
    outerRadius: number,
    innerRadius: number,
    holeDistance: number, // Relative distance from inner gear center (0-1)
    angle: number
  ): { x: number; y: number } {
    const R = outerRadius;
    const r = innerRadius;
    // d is the actual distance from the center of the inner gear
    const d = holeDistance * r;
    const t = angle;
    
    // Hypotrochoid formula
    // x(t) = (R - r) * cos(t) + d * cos((R - r) * t / r)
    // y(t) = (R - r) * sin(t) - d * sin((R - r) * t / r)
    
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) * t) / r);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) * t) / r);
    
    return { x, y };
  }
  
  // Calculate the number of rotations needed to complete a full cycle
  static calculateCycleRotations(outerTeeth: number, innerTeeth: number): number {
    const gcd = this.gcd(outerTeeth, innerTeeth);
    // LCM(R, r) / R gives the number of rotations for the outer gear (which is stationary relative to the pen path logic usually)
    // But for the angle t, we want to know when the pattern repeats.
    // The pattern repeats when t * (R - r) / r is a multiple of 2*PI
    // Actually simpler: The period is 2 * PI * LCM(R, r) / R if we think about arc lengths.
    // Let's use the standard formula: The curve closes when t = 2 * PI * LCM(R, r) / gcd(R, r) ? No.
    // The number of rotations of the inner gear around the outer gear is R/gcd(R,r).
    // The angle t goes from 0 to 2 * PI * (innerTeeth / gcd(outerTeeth, innerTeeth)) * (outerTeeth / innerTeeth)?
    
    // Let's look at the tech arch implementation:
    // return 2 * Math.PI * innerTeeth / gcd;
    // Wait, tech arch said: return 2 * Math.PI * innerTeeth / gcd;
    // Let's verify.
    // If R=10, r=5. gcd=5. result = 2*PI * 5/5 = 2*PI.
    // t goes from 0 to 2*PI.
    // (R-r)/r = (10-5)/5 = 1.
    // inner term: 1*t. cos(t). Period 2*PI. Correct.
    
    // If R=10, r=3. gcd=1. result = 2*PI * 3/1 = 6*PI.
    // (R-r)/r = 7/3.
    // inner term: 7/3 * t. Period 3 * 2*PI / 7.
    // outer term: t. Period 2*PI.
    // We need t such that t is multiple of 2*PI AND 7/3*t is multiple of 2*PI.
    // t = 2*PI * k.
    // 7/3 * 2*PI * k = 2*PI * m => 7k/3 = m => 7k = 3m.
    // Smallest integer solution: k=3.
    // So t goes to 3 * 2*PI = 6*PI.
    // Formula: 2 * PI * (innerTeeth / gcd(outerTeeth, innerTeeth)) ? No, that was 3/1 = 3.
    // Formula: 2 * PI * LCM(R, r) / R ? LCM(10,3) = 30. 30/10 = 3. 3 * 2*PI. Correct.
    
    // So the max angle is 2 * PI * innerTeeth / gcd(outerTeeth, innerTeeth).
    return 2 * Math.PI * innerTeeth / gcd;
  }
  
  // Calculate Greatest Common Divisor
  private static gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }
}
