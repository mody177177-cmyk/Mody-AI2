'use client';

import { motion } from 'framer-motion';

const dotVariants = {
  initial: { y: 0, opacity: 0.4 },
  animate: (i: number) => ({
    y: [0, -6, 0],
    opacity: [0.4, 1, 0.4],
    transition: {
      y: {
        duration: 0.8,
        repeat: Infinity,
        repeatType: 'loop' as const,
        ease: [0.45, 0, 0.55, 1],
        delay: i * 0.15,
      },
      opacity: {
        duration: 0.8,
        repeat: Infinity,
        repeatType: 'loop' as const,
        ease: [0.45, 0, 0.55, 1],
        delay: i * 0.15,
      },
    },
  }),
};

export default function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="py-4"
    >
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <div className="flex gap-3 items-start">
          {/* Glassmorphic Avatar — matches WelcomeScreen logo */}
          <div
            className="relative flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center mt-0.5"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow:
                '0 0 20px rgba(255,255,255,0.04), 0 0 40px rgba(255,255,255,0.01)',
            }}
          >
            {/* Inner radial glow */}
            <div
              className="absolute inset-0 rounded-lg"
              style={{
                background:
                  'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.06) 0%, transparent 70%)',
              }}
            />
            <span
              className="relative z-10 text-xs font-bold"
              style={{
                fontFamily: "'Share Tech Mono', monospace",
                color: 'rgba(255,255,255,0.85)',
              }}
            >
              M
            </span>
          </div>

          {/* Dots container with glow */}
          <div className="relative flex items-center gap-1.5 pt-2.5">
            {/* Subtle glow behind dots */}
            <div
              className="absolute inset-0 -inset-x-2 -inset-y-1"
              style={{
                background:
                  'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(255,255,255,0.04) 0%, transparent 100%)',
                filter: 'blur(6px)',
                pointerEvents: 'none',
              }}
            />

            {/* Animated dots */}
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="relative z-10 block w-[5px] h-[5px] rounded-full"
                style={{
                  background: 'rgba(255,255,255,0.55)',
                  boxShadow: '0 0 6px rgba(255,255,255,0.15)',
                }}
                variants={dotVariants}
                initial="initial"
                animate="animate"
                custom={i}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
