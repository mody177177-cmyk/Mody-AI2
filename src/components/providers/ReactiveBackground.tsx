'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

interface OrbProps {
  x: number;
  y: number;
  size: number;
  delay: number;
  color: string;
  duration: number;
  drift: number;
}

function LiquidOrb({ x, y, size, delay, color, duration, drift }: OrbProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConf = { damping: 80, stiffness: 25, mass: 2 };
  const smoothX = useSpring(mouseX, springConf);
  const smoothY = useSpring(mouseY, springConf);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const originX = window.innerWidth * x / 100;
    const originY = window.innerHeight * y / 100;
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
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
        filter: `blur(${size * 0.15}px)`,
      }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{
        opacity: [0, 1, 0.7, 1, 0.8],
        scale: [0.6, 1.05, 0.95, 1.08, 1],
      }}
      transition={{
        delay,
        duration: duration,
        repeat: Infinity,
        repeatType: 'mirror',
        ease: 'easeInOut',
      }}
    />
  );
}

function MeshGradient() {
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      animate={{
        background: [
          'radial-gradient(ellipse 80% 60% at 20% 30%, rgba(56,189,248,0.04) 0%, transparent 50%), radial-gradient(ellipse 60% 80% at 80% 70%, rgba(139,92,246,0.04) 0%, transparent 50%)',
          'radial-gradient(ellipse 80% 60% at 40% 50%, rgba(139,92,246,0.04) 0%, transparent 50%), radial-gradient(ellipse 60% 80% at 60% 30%, rgba(56,189,248,0.04) 0%, transparent 50%)',
          'radial-gradient(ellipse 80% 60% at 70% 70%, rgba(52,211,153,0.03) 0%, transparent 50%), radial-gradient(ellipse 60% 80% at 30% 40%, rgba(139,92,246,0.04) 0%, transparent 50%)',
          'radial-gradient(ellipse 80% 60% at 20% 30%, rgba(56,189,248,0.04) 0%, transparent 50%), radial-gradient(ellipse 60% 80% at 80% 70%, rgba(139,92,246,0.04) 0%, transparent 50%)',
        ],
      }}
      transition={{
        duration: 20,
        repeat: Infinity,
        ease: 'linear',
      }}
    />
  );
}

function NoiseOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 256;
    canvas.height = 256;

    const imageData = ctx.createImageData(256, 256);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 12; // very subtle
    }
    ctx.putImageData(imageData, 0, 0);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        opacity: 0.4,
        mixBlendMode: 'overlay',
        imageRendering: 'pixelated',
      }}
    />
  );
}

export default function ReactiveBackground() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      {/* Liquid color orbs — subtle tints */}
      <LiquidOrb x={12} y={18} size={700} delay={0}   color="rgba(56,189,248,0.06)"  duration={12} drift={0.05} />
      <LiquidOrb x={85} y={60} size={800} delay={0.5} color="rgba(139,92,246,0.05)"  duration={15} drift={0.03} />
      <LiquidOrb x={45} y={80} size={500} delay={1}   color="rgba(52,211,153,0.04)"  duration={10} drift={0.04} />
      <LiquidOrb x={90} y={12} size={450} delay={1.5} color="rgba(244,114,182,0.035)" duration={13} drift={0.06} />
      <LiquidOrb x={30} y={50} size={600} delay={2}   color="rgba(251,191,36,0.025)" duration={18} drift={0.02} />
      <LiquidOrb x={65} y={25} size={550} delay={0.8} color="rgba(99,102,241,0.04)"  duration={14} drift={0.035} />

      {/* Animated mesh gradient overlay */}
      <MeshGradient />

      {/* Film grain noise for depth */}
      <NoiseOverlay />

      {/* Bottom vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 100% 100% at 50% 50%, transparent 40%, rgba(0,0,0,0.6) 100%)',
        }}
      />
    </div>
  );
}
