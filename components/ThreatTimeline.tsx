
import React from 'react';
import { SecurityLayer } from '../types';

interface ThreatTimelineProps {
  layers: SecurityLayer[];
}

const ThreatTimeline: React.FC<ThreatTimelineProps> = ({ layers }) => {
  return (
    <div className="relative space-y-6">
      {layers.map((layer, idx) => (
        <div key={layer.id} className="flex items-center gap-4 group">
          <div className="flex flex-col items-center">
             <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all duration-300 ${
               layer.status === 'COMPLETED' 
                 ? (layer.threatDetected ? 'bg-red-500/10 border-red-500/50 text-red-500' : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500') 
                 : layer.status === 'SCANNING' ? 'bg-purple-600 border-purple-400 text-white animate-pulse' : 'bg-white/5 border-white/10 text-white/20'
             }`}>
               <i className={`fas ${layer.status === 'SCANNING' ? 'fa-spinner fa-spin' : layer.icon} text-xs`}></i>
             </div>
             {idx !== layers.length - 1 && (
               <div className="w-px h-6 bg-white/5 mt-2"></div>
             )}
          </div>
          
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <span className={`text-[11px] font-bold uppercase tracking-widest ${layer.status === 'SCANNING' ? 'text-purple-400' : 'text-white/60'}`}>
                {layer.name}
              </span>
              <span className={`text-[8px] font-bold uppercase tracking-widest ${
                layer.status === 'SCANNING' ? 'text-purple-400' : 
                layer.status === 'COMPLETED' ? (layer.threatDetected ? 'text-red-400' : 'text-emerald-400') : 'text-white/20'
              }`}>
                {layer.status}
              </span>
            </div>
            
            {layer.result && (
              <p className="text-[10px] text-white/40 font-medium leading-tight mt-0.5">
                {layer.result}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ThreatTimeline;
