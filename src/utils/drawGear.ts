
export interface GearDrawOptions {
  module: number;
  color: string;
  type: 'external' | 'internal';
  showTooth?: boolean;
}

export function drawGear(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  teeth: number,
  options: GearDrawOptions
) {
  const { module, color, type, showTooth = true } = options;
  const pressureAngle = 20; // Hardcoded standard pressure angle
  
  // Calculate Radii
  const pitchRadius = (module * teeth) / 2;
  
  // For visualization:
  // External Gear:
  //   Tip = Rp + m
  //   Root = Rp - 1.25m
  // Internal Gear (Ring):
  //   Tip (Inner) = Rp - m
  //   Root (Outer) = Rp + 1.25m
  //   We represent the Internal Gear by drawing the body boundary.
  //   The Inner Boundary is the "Hole" with teeth.
  
  // To draw the Inner Boundary of a Ring Gear:
  // It effectively looks like an External Gear, but:
  // The "Tips" (Innermost points) are at Rp - m.
  // The "Roots" (Outermost points) are at Rp + 1.25m.
  // This is different from an External Gear of size Rp (which goes Rp-1.25m to Rp+m).
  // So we cannot just reuse the External Gear path directly without parameter adjustment.
  
  let rTip: number, rRoot: number, rBase: number;
  const pressureAngleRad = (pressureAngle * Math.PI) / 180;
  const baseRadius = pitchRadius * Math.cos(pressureAngleRad);

  if (type === 'external') {
    rTip = pitchRadius + module;
    rRoot = pitchRadius - 1.25 * module;
    rBase = baseRadius;
  } else {
    // Internal
    rTip = pitchRadius - module;       // Innermost (Material starts)
    rRoot = pitchRadius + 1.25 * module; // Outermost (Material ends in root)
    rBase = baseRadius; // Base circle is still Rp * cos(alpha)
  }

  // Visualization fallback
  if (!showTooth) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    if (type === 'external') {
      ctx.arc(centerX, centerY, pitchRadius, 0, 2 * Math.PI);
    } else {
      // Draw Ring
      ctx.arc(centerX, centerY, rRoot + 10, 0, 2 * Math.PI); // Outer rim
      ctx.moveTo(centerX + pitchRadius, centerY);
      ctx.arc(centerX, centerY, pitchRadius, 0, 2 * Math.PI, true); // Inner rim
    }
    ctx.stroke();
    return;
  }

  // Generate Points
  const points: {x: number, y: number}[] = [];
  const toothCount = teeth;
  const angleStep = (2 * Math.PI) / toothCount;
  const halfToothAngle = Math.PI / (2 * teeth); // Angle of tooth (or gap) at pitch circle
  
  // Helper for involute angle offset
  // theta = inv(alpha) = tan(alpha) - alpha
  // alpha = acos(Rb/r)
  const getInv = (r: number) => {
    if (r <= rBase) return 0;
    const alpha = Math.acos(rBase / r);
    return Math.tan(alpha) - alpha;
  };

  // We pre-calculate the offset needed to center the tooth/gap.
  // For External Gear: Tooth is centered at angle 0?
  // Let's say center of Tooth is at 0.
  // Thickness at Pitch Circle = PI*m/2.
  // Half thickness angle = (PI*m/4) / Rp = PI/(2*z).
  // At Pitch Radius Rp, theta_total = halfToothAngle.
  // Involute angle at Rp is inv(Rp).
  // So origin of involute (at Base Circle) must be at:
  // angle_base = halfToothAngle + inv(Rp).
  // Then for any r, angle = angle_base - inv(r).
  
  const invRp = getInv(pitchRadius);
  const angBase = halfToothAngle + invRp;

  // For Internal Gear:
  // The "Tooth" points Inwards.
  // The profile is concave.
  // Actually, standard Internal Gear profile is just the space of an External Gear?
  // Let's use the External Gear profile but invert radii?
  // Let's try to draw the "Void" shape (Gap) of an External Gear, which is the "Tooth" of an Internal Gear?
  // No, the Tooth of Internal Gear corresponds to the Gap of External Gear.
  // So if we draw an External Gear's GAP, we get an Internal Gear's TOOTH.
  // Let's try to draw the boundary of the Internal Gear.
  // It consists of Teeth pointing IN.
  
  // Let's standardize:
  // We generate a list of radii and angles for ONE TOOTH (or Gap).
  // Then rotate.
  
  const steps = 5;
  
  for (let i = 0; i < toothCount; i++) {
    const centerAngle = i * angleStep;
    
    // External Gear: Draw Tooth
    if (type === 'external') {
      // Right Flank (Top half if angle increases CCW)
      // From Tip to Root? Or Root to Tip?
      // Let's go CCW around the gear.
      // Tooth i center at centerAngle.
      
      // 1. Right Flank (Start at Root, go to Tip)
      // Angle decreases as r increases? 
      // Right side of tooth (at positive angle relative to center? No, standard math: angle increases CCW).
      // So "Right" side is the one with smaller angle?
      // Let's say "Lower" flank.
      // r goes Root -> Tip.
      // angle = centerAngle - (angBase - inv(r))
      
      for (let s = 0; s <= steps; s++) {
        const r = rRoot + (rTip - rRoot) * (s / steps);
        if (r < rBase) {
           // Straight radial line from Root to Base
           const ang = centerAngle - angBase; // inv(base) = 0
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        } else {
           const ang = centerAngle - (angBase - getInv(r));
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        }
      }
      
      // 2. Tip Arc (from Right Tip to Left Tip)
      // Right Tip Angle: centerAngle - (angBase - inv(rTip))
      // Left Tip Angle: centerAngle + (angBase - inv(rTip))
      // Just push the Left Tip point, we can skip intermediate arc points if resolution is high enough or small arc.
      // Let's add one mid point for safety.
      // Actually the loop handles the "Right" side.
      // Now we do the "Left" side (Upper flank).
      // From Tip down to Root.
      
      for (let s = steps; s >= 0; s--) {
        const r = rRoot + (rTip - rRoot) * (s / steps);
        if (r < rBase) {
           const ang = centerAngle + angBase;
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        } else {
           const ang = centerAngle + (angBase - getInv(r));
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        }
      }
      
    } else {
      // Internal Gear: Draw Tooth (Pointing In)
      // We use the involute profile but inverted.
      // The tooth width increases as r increases.
      // Angle formula: ang = centerAngle +/- (angOffset + inv(r))
      // angOffset = halfToothAngle - inv(Rp)
      
      const angOffset = halfToothAngle - invRp;
      
      // 1. Right Flank (Start at Tip (Inner) -> Root (Outer))
      // Tip is rTip (Inner). Root is rRoot (Outer).
      // r goes from rTip to rRoot.
      // For Internal Gear, "Right" flank means angle < centerAngle?
      // Let's use the same convention: Lower angle side.
      // ang = centerAngle - (angOffset + inv(r))
      
      for (let s = 0; s <= steps; s++) {
        const r = rTip + (rRoot - rTip) * (s / steps);
        if (r < rBase) {
           // Should not happen for standard internal gears usually, but if so:
           const ang = centerAngle - angOffset; 
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        } else {
           const ang = centerAngle - (angOffset + getInv(r));
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        }
      }
      
      // 2. Root Arc (from Right Root to Left Root)
      // This is the "Gap" between teeth in the material? No, this is the Tooth Root.
      // Wait.
      // For Internal Gear, the "Tooth" is the material.
      // The "Tip" is the innermost part (rTip).
      // The "Root" is the outermost part (rRoot).
      // We just drew the Right Flank from Tip to Root.
      // Now we are at Right Root.
      // We need to go to Left Root?
      // No, this is a single tooth.
      // The "Root" of the tooth is embedded in the ring.
      // We should draw the "Tip" arc?
      // Wait.
      // External Gear: Root -> Tip -> Tip Arc -> Tip -> Root.
      // Internal Gear: Tip -> Root -> Root Arc? -> Root -> Tip.
      // Actually, for Internal Gear, the "Root" is where the tooth connects to the ring.
      // We usually don't draw the "Root Arc" for a single tooth if we are drawing the continuous profile.
      // But here we are drawing 1 tooth at a time.
      // If we draw Tip -> Root, then we are at the outer boundary.
      // The next tooth starts at its Tip.
      // We need to connect current Tooth's Root to next Tooth's Root?
      // Or does the loop handle it?
      // External Gear loop:
      // Root(Start) -> Tip -> Tip -> Root(End).
      // Next tooth starts at Root(Start).
      // So we have a "Root Arc" between teeth implicitly?
      // My External Gear code:
      // Starts at Root. Ends at Root.
      // Next iteration starts at Root.
      // So there is a straight line between Root(End) of Tooth i and Root(Start) of Tooth i+1?
      // Yes, if `points` are just connected.
      // Ideally there should be a Root Arc (Gap).
      // But my code starts at `rRoot` and ends at `rRoot`.
      // The gap is handled by the spacing between teeth?
      // Let's check the angles.
      // Tooth i: Center `c_i`.
      // Right Root: `c_i - angBase`.
      // Left Root: `c_i + angBase`.
      // Tooth i+1: Center `c_i + pitch`.
      // Right Root: `c_i + pitch - angBase`.
      // Gap: `(c_i + pitch - angBase) - (c_i + angBase) = pitch - 2*angBase`.
      // `pitch = 4*halfToothAngle`.
      // `angBase = halfToothAngle + inv(Rp)`.
      // Gap = `4*HTA - 2*HTA - 2*inv(Rp) = 2*HTA - 2*inv(Rp)`.
      // If `inv(Rp)` is large, Gap could be negative? (Undercut).
      // But generally yes, it connects.
      
      // For Internal Gear:
      // We draw Tip -> Root.
      // Then we need to go back to Tip?
      // Or Tip -> Root -> (Left Flank) -> Tip.
      // Yes.
      // 1. Tip -> Root (Right Flank)
      // 2. Root -> Root (Root Arc? No, Root is in the material).
      // 3. Root -> Tip (Left Flank).
      // 4. Tip -> Tip (Tip Arc).
      
      // Let's do Left Flank (Upper).
      // From Root down to Tip.
      for (let s = steps; s >= 0; s--) {
        const r = rTip + (rRoot - rTip) * (s / steps);
        if (r < rBase) {
           const ang = centerAngle + angOffset;
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        } else {
           const ang = centerAngle + (angOffset + getInv(r));
           points.push({
             x: centerX + r * Math.cos(ang),
             y: centerY + r * Math.sin(ang)
           });
        }
      }
      
      // Note: We need to connect the "Tip" of this tooth to the "Tip" of the next tooth?
      // No, the "Tip" is the inner rim.
      // The "Root" is the outer rim.
      // Between teeth (at the Tip/Inner radius), there is a "Gap" (the space between teeth).
      // Wait.
      // External Gear: Teeth stick OUT. Gaps are at Root.
      // Internal Gear: Teeth stick IN. Gaps are at Tip (Inner).
      // So between Tooth i and Tooth i+1, we need an arc at `rTip`? No, at `rRoot`?
      // The space between teeth is where the external gear tooth goes.
      // That space is "empty".
      // But we are drawing the "Solid" part (The Ring).
      // So we are drawing the Material.
      // The Material exists between `rRoot` (Outer) and the Profile.
      // The Profile goes from `rRoot` to `rTip`.
      // The "Gap" (Empty space) is bounded by the Profiles.
      // The "Land" (Tip of Internal Tooth) is at `rTip`.
      // So we need an arc at `rTip` between the Left Flank of this tooth and Right Flank of this tooth?
      // Yes. My code does:
      // Right Flank (Tip->Root)
      // Left Flank (Root->Tip)
      // So we end at Left Tip.
      // Next tooth starts at Right Tip.
      // So we need an arc from Left Tip to Right Tip?
      // Actually, my code just connects them with a line if I don't add arc points.
      // But for Internal Gear, the "Tip" is the Top Land.
      // So yes, we should probably just rely on the connection or add arc points.
      // Given the resolution, a straight line at `rTip` is fine for small gaps.
    }
  }

  ctx.beginPath();
  if (points.length > 0) {
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
  }
  
  if (type === 'internal') {
    // For internal gear, we just drew the inner boundary (the teeth).
    // We also need the outer rim to make it a solid ring.
    // Use 'evenodd' rule or draw outer circle separately?
    // Let's draw the Outer Circle as a sub-path.
    // If we use fill with 'evenodd', it works.
    // If stroke, we just stroke both.
    
    // Move to outer circle start
    const outerR = rRoot + module * 2;
    ctx.moveTo(centerX + outerR, centerY);
    ctx.arc(centerX, centerY, outerR, 0, Math.PI * 2);
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Optional: fill
  // ctx.fillStyle = color + '20';
  // ctx.fill();
  
  // Draw Annotation Circles
  if (showTooth) {
    ctx.save();
    ctx.lineWidth = 1;
    // Pitch Circle
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = color; // + '80'
    ctx.arc(centerX, centerY, pitchRadius, 0, Math.PI * 2);
    ctx.stroke();
    
    // Addendum/Dedendum
    ctx.beginPath();
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = color + '60';
    ctx.arc(centerX, centerY, rTip, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, rRoot, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
