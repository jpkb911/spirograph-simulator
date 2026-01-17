import React, { useRef, useEffect } from 'react';
import { GearParameters, TrailPoint } from '../types';
import { SpirographCalculator } from '../utils/spirograph';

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
    // Delay initial resize slightly to ensure container has size
    setTimeout(handleResize, 0);
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle Clear
  useEffect(() => {
    if (shouldClear) {
      trailRef.current = [];
      angleRef.current = 0;
      onClearComplete();
      
      // Force a clear of the canvas immediately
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
      
      // Clear canvas for this frame
      ctx.clearRect(0, 0, width, height);
      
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
                // Note: We use the trail width from the first point of the segment or current params?
                // Ideally store width in TrailPoint. For now use current params.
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
        // Speed factor: 0.05 radians per frame * speed multiplier
        const speed = gearParams.rotationSpeed * 0.05;
        angleRef.current += speed;
        
        const R = gearParams.outerGearTeeth * 2; 
        const r = gearParams.innerGearTeeth * 2;
        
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
      
      // Draw Gears (Visual feedback)
      const R = gearParams.outerGearTeeth * 2;
      const r = gearParams.innerGearTeeth * 2;
      const currentAngle = angleRef.current;

      // Outer Gear
      ctx.beginPath();
      ctx.strokeStyle = '#94a3b8'; 
      ctx.lineWidth = 2;
      ctx.arc(centerX, centerY, R, 0, 2 * Math.PI);
      ctx.stroke();
      
      // Inner Gear
      const innerCenterX = centerX + (R - r) * Math.cos(currentAngle);
      const innerCenterY = centerY + (R - r) * Math.sin(currentAngle);
      
      ctx.beginPath();
      ctx.strokeStyle = '#818cf8'; 
      ctx.lineWidth = 2;
      ctx.arc(innerCenterX, innerCenterY, r, 0, 2 * Math.PI);
      ctx.stroke();
      
      // Pen Hole
      const currentPoint = SpirographCalculator.calculatePoint(R, r, gearParams.holeDistance, currentAngle);
      ctx.beginPath();
      ctx.fillStyle = gearParams.trailColor;
      ctx.arc(centerX + currentPoint.x, centerY + currentPoint.y, 5, 0, 2 * Math.PI);
      ctx.fill();
      
      // Radius line
      ctx.beginPath();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.moveTo(innerCenterX, innerCenterY);
      ctx.lineTo(centerX + currentPoint.x, centerY + currentPoint.y);
      ctx.stroke();
      
      requestRef.current = requestAnimationFrame(animate);
    };
    
    requestRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isAnimating, gearParams]);  // Re-bind if params change? 
  // Wait, if angle is in dep array, it re-runs effect every frame. 
  // Performance killer!
  // 'angle' should not be in dependency array for the animate function definition 
  // if we use a ref for angle or functional state update.
  // But we need the current angle for the calculation.
  
  // Better approach: Use a ref for the angle to avoid re-triggering effect,
  // but we need to trigger re-render or just rely on the loop.
  // Since we are drawing to canvas, we don't need React re-renders for the view.
  // We only need the animation loop.
  
  return (
    <div ref={containerRef} className="w-full h-full min-h-[500px] bg-zinc-50 dark:bg-zinc-900 rounded-xl overflow-hidden shadow-inner relative">
       <canvas ref={canvasRef} className="block w-full h-full" />
       
       {!isAnimating && trailRef.current.length === 0 && (
         <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
           <p className="text-zinc-400 font-medium">Click Start to draw</p>
         </div>
       )}
    </div>
  );
};

export default SpirographCanvas;
