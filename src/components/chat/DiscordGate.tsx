import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DiscordGateProps {
  onUnlock: () => void;
  isDark: boolean;
}

export default function DiscordGate({ onUnlock, isDark }: DiscordGateProps) {
  const [hasClicked, setHasClicked] = useState(false);

  useEffect(() => {
    if (hasClicked) {
      const timer = setTimeout(() => {
        onUnlock();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [hasClicked, onUnlock]);

  const handleJoin = () => {
    window.open('https://discord.gg/vtJyS57G4m', '_blank');
    setHasClicked(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-4"
      style={{
        background: 'rgba(0,0,0,0.97)',
        backdropFilter: 'blur(40px)',
      }}
    >
      {/* Ambient glow orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/3 left-1/3 w-[400px] h-[400px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(88,101,242,0.12) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
        />
        <div
          className="absolute bottom-1/3 right-1/3 w-[300px] h-[300px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(88,101,242,0.08) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
      </div>

      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-w-md w-full p-8 rounded-3xl text-center"
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(40px)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        {/* Discord Icon */}
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.2 }}
          className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #5865F2, #4752C4)',
            boxShadow: '0 8px 32px rgba(88,101,242,0.3)',
          }}
        >
          <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 127.14 96.36">
            <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.31,60,73.31,53s5-12.74,11.43-12.74S96.2,46,96.09,53,91,65.69,84.69,65.69Z" />
          </svg>
        </motion.div>

        <h2
          className="text-2xl font-bold mb-3 tracking-tight"
          style={{
            fontFamily: "'Share Tech Mono', monospace",
            color: 'rgba(255,255,255,0.95)',
          }}
        >
          Join MODY AI Discord
        </h2>
        <p
          className="mb-8 text-[15px] leading-relaxed"
          style={{ color: 'rgba(255,255,255,0.45)' }}
        >
          To use the MODY AI application, you must first join our official Discord server. Get updates, share prompts, and connect with the community!
        </p>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleJoin}
          className="w-full flex items-center justify-center gap-3 text-white px-6 py-4 rounded-xl font-semibold transition-all"
          style={{
            background: 'linear-gradient(135deg, #5865F2, #4752C4)',
            boxShadow: '0 4px 20px rgba(88,101,242,0.3)',
            fontFamily: "'Fira Code', monospace",
            fontSize: '14px',
          }}
        >
          {hasClicked ? (
            <span className="flex items-center gap-2">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
              />
              Verifying...
            </span>
          ) : (
            'Join Discord to Unlock'
          )}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}
