
import React, { useEffect, useState } from 'react';

interface TrustMeterProps {
  score: number;
}

const TrustMeter: React.FC<TrustMeterProps> = ({ score }) => {
  const [displayScore, setDisplayScore] = useState(0);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    let start = 0;
    const duration = 1200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.floor(ease * score));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [score]);

  const getColor = (s: number) => {
    if (s > 75) return '#10b981'; // safe
    if (s > 40) return '#f59e0b'; // warning
    return '#ef4444'; // critical
  };

  const color = getColor(score);
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center bg-white/5 p-6 rounded-2xl border border-white/10 w-full">
      <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-4">
        Security Index
      </div>
      
      <div className="relative flex items-center justify-center">
        <svg width="120" height="120" className="transform -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
          <circle 
            cx="60" cy="60" r={radius} 
            fill="none" 
            stroke={color}
            strokeWidth="6" 
            strokeLinecap="round"
            strokeDasharray={circumference}
            style={{ 
              strokeDashoffset: offset,
              transition: 'stroke-dashoffset 1.2s ease-out'
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-3xl font-black text-white">
            {displayScore}%
          </span>
          <span className="text-[9px] font-bold text-white/20 uppercase">
             Trust
          </span>
        </div>
      </div>
    </div>
  );
};

export default TrustMeter;
