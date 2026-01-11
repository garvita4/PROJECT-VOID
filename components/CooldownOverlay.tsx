
import React, { useEffect, useState, useRef } from 'react';

interface CooldownOverlayProps {
  isActive: boolean;
  onComplete: () => void;
  duration: number;
  children?: React.ReactNode;
}

const CooldownOverlay: React.FC<CooldownOverlayProps> = ({ isActive, onComplete, duration, children }) => {
  const [timeLeft, setTimeLeft] = useState(duration / 1000);
  const [isTimerDone, setIsTimerDone] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsTimerDone(false);
      setTimeLeft(duration / 1000);
      return;
    }

    const end = Date.now() + duration;
    timerRef.current = window.setInterval(() => {
      const remaining = (end - Date.now()) / 1000;
      if (remaining <= 0) {
        clearInterval(timerRef.current!);
        setIsTimerDone(true);
        onComplete();
        return;
      }
      setTimeLeft(remaining);
    }, 50);

    return () => clearInterval(timerRef.current!);
  }, [isActive, duration, onComplete]);

  if (!isActive) return null;

  const progress = timeLeft / (duration / 1000);

  return (
    <div className="fixed inset-0 z-[200] overflow-y-auto bg-black/95 backdrop-blur-xl animate-in fade-in duration-500">
      <div className="relative min-h-screen flex flex-col items-center justify-start p-6 pt-16">
        <div className="w-full max-w-4xl text-center mb-10">
          <div className="inline-block px-4 py-1 bg-red-600 rounded-md text-[10px] font-black uppercase tracking-[0.3em] text-white mb-6">
            Threat Alert
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white uppercase italic tracking-tighter mb-2">
            Protocol Void Active
          </h2>
          <p className="text-purple-400 font-bold uppercase tracking-[0.3em] text-[10px]">Critical Vulnerability Detected</p>
        </div>

        <div className="w-full max-w-5xl bg-white/[0.03] border border-white/10 rounded-3xl p-8 mb-12">
           {children}
        </div>

        <div className="w-full max-w-md flex flex-col items-center gap-6 pb-20">
           <div className="flex items-center gap-3 text-white/40">
             <i className="fas fa-shield-virus text-purple-500"></i>
             <span className="text-[10px] font-bold uppercase tracking-widest">
               {isTimerDone ? "Finalizing Audit Voice..." : `Isolation Timer: ${Math.ceil(timeLeft)}s`}
             </span>
           </div>
           <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
             <div 
               className="h-full bg-purple-600 transition-all duration-75"
               style={{ width: `${progress * 100}%` }}
             ></div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default CooldownOverlay;
