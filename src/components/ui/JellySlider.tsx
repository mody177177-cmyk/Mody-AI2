'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, useTransform, useAnimation, animate } from 'framer-motion';

interface JellySliderProps {
  min?: number;
  max?: number;
  value: number;
  onChange: (val: number) => void;
  label?: string;
  step?: number;
}

export default function JellySlider({ min = 0, max = 100, value, onChange, label, step = 1 }: JellySliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Motion values for smooth physics
  const x = useMotionValue(0);
  const thumbScaleX = useMotionValue(1);
  const thumbScaleY = useMotionValue(1);
  
  // Calculate percentage based on min/max
  const percentage = ((value - min) / (max - min)) * 100;

  useEffect(() => {
    if (!isDragging && containerRef.current) {
      const containerWidth = containerRef.current.offsetWidth;
      const thumbWidth = 24; // width of thumb
      const trackWidth = containerWidth - thumbWidth;
      const targetX = ((value - min) / (max - min)) * trackWidth;
      animate(x, targetX, { type: 'spring', stiffness: 300, damping: 20 });
    }
  }, [value, min, max, isDragging, x]);

  const handleDrag = (event: any, info: any) => {
    if (!containerRef.current) return;
    
    // Stretch effect while dragging
    const velocity = Math.abs(info.velocity.x);
    const stretch = Math.min(1 + velocity / 1000, 1.6);
    const squish = Math.max(1 - velocity / 2000, 0.6);
    
    thumbScaleX.set(stretch);
    thumbScaleY.set(squish);

    const containerWidth = containerRef.current.offsetWidth;
    const thumbWidth = 24;
    const trackWidth = containerWidth - thumbWidth;
    
    // Calculate new value based on x position
    let newX = x.get();
    let percent = Math.max(0, Math.min(1, newX / trackWidth));
    
    let newValue = min + percent * (max - min);
    if (step) {
      newValue = Math.round(newValue / step) * step;
    }
    
    onChange(newValue);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    // Snap back to normal shape
    animate(thumbScaleX, 1, { type: 'spring', stiffness: 500, damping: 15 });
    animate(thumbScaleY, 1, { type: 'spring', stiffness: 500, damping: 15 });
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const containerWidth = rect.width;
    const thumbWidth = 24;
    const trackWidth = containerWidth - thumbWidth;
    
    let percent = Math.max(0, Math.min(1, (clickX - thumbWidth/2) / trackWidth));
    let newValue = min + percent * (max - min);
    if (step) {
      newValue = Math.round(newValue / step) * step;
    }
    onChange(newValue);
  };

  // Dynamic colors
  const activeColor = 'rgba(255,255,255,0.9)';
  const trackColor = 'rgba(255,255,255,0.1)';

  return (
    <div className="w-full flex flex-col gap-3 my-2">
      <svg className="hidden">
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {label && (
        <div className="flex justify-between items-center text-xs font-mono-heading uppercase tracking-widest text-white/50">
          <span>{label}</span>
          <span className="text-white/80">{value.toFixed(step < 1 ? 2 : 0)}</span>
        </div>
      )}

      {/* Gooey Container */}
      <div 
        className="relative h-8 flex items-center cursor-pointer group"
        ref={containerRef}
        onClick={handleTrackClick}
        style={{ filter: 'url(#goo)' }}
      >
        {/* Track Background */}
        <div className="absolute left-0 right-0 h-4 rounded-full" style={{ backgroundColor: trackColor }} />
        
        {/* Active Track (Liquid fill) */}
        <motion.div 
          className="absolute left-0 h-4 rounded-full origin-left"
          style={{ 
            backgroundColor: activeColor,
            width: useTransform(x, val => val + 12) // +12 to reach middle of thumb
          }}
        />

        {/* Jelly Thumb */}
        <motion.div
          className="absolute w-6 h-6 rounded-full flex items-center justify-center z-10"
          style={{ 
            x, 
            backgroundColor: activeColor,
            scaleX: thumbScaleX,
            scaleY: thumbScaleY
          }}
          drag="x"
          dragConstraints={containerRef}
          dragElastic={0.1}
          dragMomentum={false}
          onDragStart={() => setIsDragging(true)}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {/* Inner highlight for glass effect */}
          <div className="absolute inset-1 rounded-full bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />
        </motion.div>
      </div>
    </div>
  );
}
