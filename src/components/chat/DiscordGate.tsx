import { useState, useEffect } from 'react';

interface DiscordGateProps {
  onUnlock: () => void;
  isDark: boolean;
}

export default function DiscordGate({ onUnlock, isDark }: DiscordGateProps) {
  const [hasClicked, setHasClicked] = useState(false);

  useEffect(() => {
    // Small delay to allow the window to open before unlocking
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
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 backdrop-blur-3xl ${isDark ? 'bg-black/95 text-white' : 'bg-white/95 text-black'}`}>
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent pointer-events-none" />
      <div className={`relative max-w-md w-full p-8 rounded-3xl border shadow-2xl text-center ${isDark ? 'bg-black/60 border-white/10' : 'bg-white/60 border-black/10'}`}>
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-[#5865F2] flex items-center justify-center shadow-lg shadow-[#5865F2]/20">
          <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 127.14 96.36">
            <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.31,60,73.31,53s5-12.74,11.43-12.74S96.2,46,96.09,53,91,65.69,84.69,65.69Z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-3 tracking-tight">Join MODY AI Discord</h2>
        <p className={`mb-8 text-[15px] leading-relaxed ${isDark ? 'text-white/60' : 'text-black/60'}`}>
          To use the MODY AI application, you must first join our official Discord server. Get updates, share prompts, and connect with the community!
        </p>
        <button 
          onClick={handleJoin}
          className="w-full flex items-center justify-center gap-3 bg-[#5865F2] hover:bg-[#4752C4] text-white px-6 py-4 rounded-xl font-semibold transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
        >
          {hasClicked ? 'Verifying...' : 'Join Discord to Unlock'}
        </button>
      </div>
    </div>
  );
}
