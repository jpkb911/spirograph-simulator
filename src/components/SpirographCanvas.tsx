import React, { useRef, useEffect } from 'react';
import { GearParameters, TrailPoint } from '../types';
import { SpirographCalculator } from '../utils/spirograph';
import { drawGear } from '../utils/drawGear';

interface SpirographCanvasProps {
  gearParams: GearParameters;
  isAnimating: boolean;
  shouldClear: boolean;
  onClearComplete: () => void;
  shouldSave: boolean;
  onSaveComplete: () => void;
}

const SpirographCanvas: React.FC<SpirographCanvasProps> = ({
  gearParams,
  isAnimating,
  shouldClear,
  onClearComplete,
  shouldSave,
  onSaveComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0);
  const requestRef = useRef<number>();
  const trailRef = useRef<TrailPoint[]>([]);
  
  // Initialize canvas size
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        
        canvasRef.current.width = width * dpr;
        canvasRef.current.height = height * dpr;
        canvasRef.current.style.width = `${width}px`;
        canvasRef.current.style.height = `${height}px`;
        
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.scale(dpr, dpr);
      }
    };
    
    window.addEventListener('resize', handleResize);
    setTimeout(handleResize, 0);
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle Clear
  useEffect(() => {
    if (shouldClear) {
      trailRef.current = [];
      angleRef.current = 0;
      onClearComplete();
      
      if (canvasRef.current && containerRef.current) {
         const ctx = canvasRef.current.getContext('2d');
         const { width, height } = containerRef.current.getBoundingClientRect();
         if (ctx) ctx.clearRect(0, 0, width, height);
      }
    }
  }, [shouldClear, onClearComplete]);

  // Handle Save
  useEffect(() => {
    if (shouldSave && canvasRef.current) {
      const link = document.createElement('a');
      link.download = `spirograph-${Date.now()}.png`;
      link.href = canvasRef.current.toDataURL();
      link.click();
      onSaveComplete();
    }
  }, [shouldSave, onSaveComplete]);

  // Animation Loop
  useEffect(() => {
    const animate = () => {
      if (!canvasRef.current || !containerRef.current) return;
      
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;
      
      const { width, height } = containerRef.current.getBoundingClientRect();
      const centerX = width / 2;
      const centerY = height / 2;
      
      ctx.clearRect(0, 0, width, height);
      
      // Calculate Radii based on Module
      const module = gearParams.module || 4; // Default if undefined
      const R = (gearParams.outerGearTeeth * module) / 2;
      const r = (gearParams.innerGearTeeth * module) / 2;
      
      // Draw Trail
      if (trailRef.current.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        let startIndex = 0;
        let currentColor = trailRef.current[0].color;
        
        for (let i = 1; i < trailRef.current.length; i++) {
            if (trailRef.current[i].color !== currentColor || i === trailRef.current.length - 1) {
                ctx.beginPath();
                ctx.strokeStyle = currentColor;
                ctx.lineWidth = gearParams.trailWidth; 
                ctx.moveTo(trailRef.current[startIndex].x + centerX, trailRef.current[startIndex].y + centerY);
                
                const endIndex = i === trailRef.current.length - 1 ? i : i - 1;
                
                for (let j = startIndex + 1; j <= endIndex; j++) {
                    ctx.lineTo(trailRef.current[j].x + centerX, trailRef.current[j].y + centerY);
                }
                ctx.stroke();
                
                startIndex = i;
                currentColor = trailRef.current[i].color;
            }
        }
      }
      
      // Update Angle & Add Point
      if (isAnimating) {
        const speed = gearParams.rotationSpeed * 0.05;
        angleRef.current += speed;
        
        // Note: The SpirographCalculator might assume simple radii.
        // We need to ensure it matches our visual radii.
        // Spirograph formula uses R and r.
        // If we use the same R and r values, it should be consistent.
        
        const point = SpirographCalculator.calculatePoint(R, r, gearParams.holeDistance, angleRef.current);
        
        trailRef.current.push({
          x: point.x,
          y: point.y,
          color: gearParams.trailColor
        });
        
        if (trailRef.current.length > 5000) {
            trailRef.current.shift();
        }
      }
      
      // Draw Gears
      const currentAngle = angleRef.current;

      // 1. Outer Gear (Fixed Ring)
      drawGear(ctx, centerX, centerY, gearParams.outerGearTeeth, {
        module,
        pressureAngle: gearParams.pressureAngle || 20,
        color: '#94a3b8',
        type: 'internal',
        showTooth: gearParams.showTooth
      });
      
      // 2. Inner Gear (Moving Pinion)
      const dist = R - r;
      const innerCenterX = centerX + dist * Math.cos(currentAngle);
      const innerCenterY = centerY + dist * Math.sin(currentAngle);
      
      // Rotation of the inner gear
      // The inner gear rotates around its own center.
      // Rotation angle phi:
      // phi = currentAngle * (1 - R/r)
      const phi = currentAngle * (1 - R/r);
      
      ctx.save();
      ctx.translate(innerCenterX, innerCenterY);
      ctx.rotate(phi);
      
      drawGear(ctx, 0, 0, gearParams.innerGearTeeth, {
        module,
        pressureAngle: gearParams.pressureAngle || 20,
        color: '#818cf8',
        type: 'external',
        showTooth: gearParams.showTooth
      });
      
      // Draw Hole/Pen Position relative to gear center
      // Hole is at distance (holeDistance * r) from gear center
      // Angle relative to gear frame?
      // The pen is fixed on the gear.
      // If gear is at angle 0 (start), where is the pen?
      // Usually on the X axis (radius).
      // So in the rotated frame, the pen is just at (holeRadius, 0).
      
      const holeRadius = r * gearParams.holeDistance;
      
      ctx.beginPath();
      ctx.fillStyle = gearParams.trailColor;
      ctx.arc(holeRadius, 0, 5, 0, 2 * Math.PI);
      ctx.fill();
      
      // Radius line
      ctx.beginPath();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.moveTo(0, 0);
      ctx.lineTo(holeRadius, 0);
      ctx.stroke();
      
      ctx.restore();
      
      requestRef.current = requestAnimationFrame(animate);
    };
    
    requestRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isAnimating, gearParams]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

export default SpirographCanvas;
