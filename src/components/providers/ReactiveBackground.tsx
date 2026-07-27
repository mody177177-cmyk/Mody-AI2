'use client';

import { useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useTheme } from '@/components/providers/ThemeProvider';

interface OrbProps {
  x: number;
  y: number;
  size: number;
  delay: number;
  color: string;
  lightColor: string;
  duration: number;
  drift: number;
  isDark: boolean;
}

function LiquidOrb({ x, y, size, delay, color, lightColor, duration, drift, isDark }: OrbProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConf = { damping: 100, stiffness: 10, mass: 3 };
  const smoothX = useSpring(mouseX, springConf);
  const smoothY = useSpring(mouseY, springConf);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const originX = (window.innerWidth * x) / 100;
    const originY = (window.innerHeight * y) / 100;
    mouseX.set(originX);
    mouseY.set(originY);

    const handleMove = (e: MouseEvent) => {
      const dx = (e.clientX - originX) * drift;
      const dy = (e.clientY - originY) * drift;
      mouseX.set(originX - dx);
      mouseY.set(originY - dy);
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [mouseX, mouseY, x, y, drift]);

  const activeColor = isDark ? color : lightColor;

  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{
        width: size,
        height: size,
        x: smoothX,
        y: smoothY,
        translateX: '-50%',
        translateY: '-50%',
        backgroundColor: activeColor,
        boxShadow: `0 0 ${size * 0.2}px ${activeColor}`,
      }}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{
        opacity: 1,
        scale: [0.8, 1.2, 0.9, 1.1, 0.8],
        rotate: [0, 90, 180, 270, 360],
        borderRadius: [
          '40% 60% 70% 30% / 40% 50% 60% 50%',
          '60% 40% 30% 70% / 60% 30% 70% 40%',
          '50% 50% 60% 40% / 50% 60% 40% 50%',
          '40% 60% 70% 30% / 40% 50% 60% 50%',
        ]
      }}
      transition={{
        opacity: { duration: 2, delay },
        scale: { duration: duration * 0.8, repeat: Infinity, ease: 'easeInOut' },
        rotate: { duration: duration * 1.5, repeat: Infinity, ease: 'linear' },
        borderRadius: { duration: duration, repeat: Infinity, ease: 'easeInOut' },
      }}
    />
  );
}

function GooFilter() {
  return (
    <svg className="absolute w-0 h-0" aria-hidden="true">
      <defs>
        <filter id="liquid-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="40" result="blur" />
          <feColorMatrix 
            in="blur" 
            mode="matrix" 
            values="1 0 0 0 0  
                    0 1 0 0 0  
                    0 0 1 0 0  
                    0 0 0 80 -30" 
            result="goo" 
          />
          <feBlend in="SourceGraphic" in2="goo" />
        </filter>
      </defs>
    </svg>
  );
}

export default function ReactiveBackground() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div 
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none transition-colors duration-700"
      style={{ backgroundColor: isDark ? '#000000' : '#fafafa' }}
    >
      <GooFilter />
      
      <div 
        className="absolute inset-0 w-full h-full"
        style={{ filter: 'url(#liquid-goo)', opacity: isDark ? 0.8 : 0.4 }}
      >
        <LiquidOrb x={20} y={30} size={500} delay={0}   color="#2563eb" lightColor="#93c5fd" duration={20} drift={0.06} isDark={isDark} />
        <LiquidOrb x={80} y={70} size={600} delay={1}   color="#7c3aed" lightColor="#c4b5fd" duration={25} drift={0.04} isDark={isDark} />
        <LiquidOrb x={50} y={50} size={450} delay={0.5} color="#06b6d4" lightColor="#a5f3fc" duration={22} drift={0.05} isDark={isDark} />
        <LiquidOrb x={70} y={20} size={550} delay={2}   color="#db2777" lightColor="#fbcfe8" duration={28} drift={0.03} isDark={isDark} />
        <LiquidOrb x={30} y={80} size={400} delay={1.5} color="#10b981" lightColor="#a7f3d0" duration={24} drift={0.07} isDark={isDark} />
      </div>

      {/* Glass overlay — darker for dark mode, lighter for light mode */}
      <div 
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{
          backdropFilter: isDark ? 'blur(80px) saturate(200%) brightness(0.6)' : 'blur(100px) saturate(150%) brightness(1.1)',
          WebkitBackdropFilter: isDark ? 'blur(80px) saturate(200%) brightness(0.6)' : 'blur(100px) saturate(150%) brightness(1.1)',
          background: isDark 
            ? 'radial-gradient(ellipse at center, rgba(10,10,10,0.1) 0%, rgba(0,0,0,0.85) 100%)'
            : 'radial-gradient(ellipse at center, rgba(255,255,255,0.3) 0%, rgba(250,250,250,0.9) 100%)',
        }}
      />
      
      {/* Specular highlight */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 40%, transparent 60%, rgba(255,255,255,0.01) 100%)'
            : 'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, transparent 40%, transparent 60%, rgba(255,255,255,0.2) 100%)',
        }}
      />
      
      {/* Film Grain — only in dark mode */}
      {isDark && (
        <div 
          className="absolute inset-0 opacity-[0.04] mix-blend-overlay pointer-events-none"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}
        />
      )}
    </div>
  );
}
