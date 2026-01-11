
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Scanner from './components/Scanner';
import TrustMeter from './components/TrustMeter';
import ThreatTimeline from './components/ThreatTimeline';
import CooldownOverlay from './components/CooldownOverlay';
import { AnalysisPayload, ScanResult, SecurityLayer, ThreatLevel } from './types';
import { INITIAL_LAYERS, COOLDOWN_DURATION } from './constants';
import { performDeepAnalysis } from './services/geminiService';
import { GoogleGenAI, Modality } from "@google/genai";

const App: React.FC = () => {
  const [layers, setLayers] = useState<SecurityLayer[]>(INITIAL_LAYERS);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isCooldownActive, setIsCooldownActive] = useState(false);
  const [isCritical, setIsCritical] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  };

  const stopAllAudio = useCallback(() => {
    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch (e) {}
      audioSourceRef.current = null;
    }
  }, []);

  const handleReset = useCallback(() => {
    stopAllAudio();
    setScanResult(null);
    setIsCritical(false);
    setIsCooldownActive(false);
    setTimerFinished(false);
    setLayers(INITIAL_LAYERS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stopAllAudio]);

  const playAudio = async (text: string): Promise<void> => {
    return new Promise(async (resolve) => {
      try {
        setIsAudioLoading(true);
        initAudio();
        const ctx = audioContextRef.current!;
        stopAllAudio();

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
        
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { 
              voiceConfig: { 
                prebuiltVoiceConfig: { voiceName: 'Kore' } 
              } 
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const binaryString = atob(base64Audio);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
          const dataInt16 = new Int16Array(bytes.buffer);
          const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
          const channelData = buffer.getChannelData(0);
          for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;

          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(ctx.destination);
          audioSourceRef.current = source;
          
          source.onended = () => {
            setIsAudioLoading(false);
            resolve();
          };

          source.start(0);
        } else {
          setIsAudioLoading(false);
          resolve();
        }
      } catch (e) { 
        console.error("Audio engine failed", e);
        setIsAudioLoading(false);
        resolve();
      }
    });
  };

  const getThreatColors = (score: number) => {
    if (score <= 25) return { text: 'text-red-500', border: 'border-red-500/20', label: 'CRITICAL', bg: 'bg-red-500/5', accent: '#ef4444' };
    if (score <= 50) return { text: 'text-orange-500', border: 'border-orange-500/20', label: 'HIGH', bg: 'bg-orange-500/5', accent: '#f97316' };
    if (score <= 75) return { text: 'text-yellow-500', border: 'border-yellow-500/20', label: 'MEDIUM', bg: 'bg-yellow-500/5', accent: '#eab308' };
    return { text: 'text-emerald-500', border: 'border-emerald-500/20', label: 'LOW', bg: 'bg-emerald-500/5', accent: '#10b981' };
  };

  const handleScan = async (payload: AnalysisPayload) => {
    initAudio();
    setIsScanning(true);
    setScanResult(null);
    setTimerFinished(false);
    
    for (let i = 0; i < INITIAL_LAYERS.length; i++) {
      setLayers(prev => prev.map((l, idx) => 
        idx === i ? { ...l, status: 'SCANNING' } : l
      ));
      await new Promise(r => setTimeout(r, 600));
    }

    try {
      const result = await performDeepAnalysis(payload);
      
      const completedLayers = INITIAL_LAYERS.map(l => {
        const aiL = result.layerResults.find(r => r.layerId === l.id);
        return { 
          ...l, 
          status: 'COMPLETED' as const, 
          threatDetected: !!aiL?.threatDetected, 
          result: aiL?.details || 'Analyzed.' 
        };
      });
      setLayers(completedLayers);

      setScanResult(result);
      const isCriticalThreat = result.overallScore <= 25;
      setIsCritical(isCriticalThreat);

      if (isCriticalThreat) {
        setIsCooldownActive(true);
      } else {
        setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' }), 300);
      }
    } catch (e) {
      setLayers(INITIAL_LAYERS.map(l => ({ ...l, status: 'FAILED' })));
    } finally {
      setIsScanning(false);
    }
  };

  const ResultContent = ({ result, layers }: { result: ScanResult, layers: SecurityLayer[] }) => {
    const colors = getThreatColors(result.overallScore);
    
    return (
      <div className="flex flex-col gap-6 w-full animate-in fade-in duration-300">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          <div className="lg:col-span-4 flex flex-col gap-4">
            <TrustMeter score={result.overallScore} />
            
            <div className={`p-4 rounded-xl border ${colors.border} ${colors.bg} text-center`}>
               <h4 className="text-[10px] font-bold uppercase tracking-widest mb-1 opacity-50 text-white">Threat Level</h4>
               <p className={`text-2xl font-black uppercase tracking-tighter ${colors.text}`}>
                 {result.threatLevel}
               </p>
            </div>

            <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-center">
              <h4 className="text-[10px] font-bold uppercase tracking-widest mb-2 opacity-30 text-white">Confidence</h4>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-end">
                  <span className="text-xl font-bold text-white">{result.confidenceScore}%</span>
                  <span className="text-[8px] font-medium text-purple-400 uppercase tracking-widest">Precision</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-purple-500" 
                    style={{ width: `${result.confidenceScore}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="bg-white/5 p-3 rounded-xl border border-white/10 flex items-center justify-between gap-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Voice Report</span>
              <div className="flex gap-2">
                <button 
                  onClick={() => playAudio(`Assessment score: ${result.overallScore}. Summary: ${result.recommendation}.`)}
                  disabled={isAudioLoading}
                  className="flex items-center gap-2 px-4 py-1.5 bg-purple-600 rounded-lg text-[10px] font-bold uppercase text-white hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  <i className={`fas ${isAudioLoading ? 'fa-circle-notch fa-spin' : 'fa-volume-high'}`}></i>
                  EN
                </button>
                <button 
                  onClick={() => playAudio(`${result.recommendationHindi}.`)}
                  disabled={isAudioLoading}
                  className="flex items-center gap-2 px-4 py-1.5 bg-white/5 border border-white/20 rounded-lg text-[10px] font-bold uppercase text-purple-400 hover:bg-white/10 transition-colors"
                >
                  HI
                </button>
              </div>
            </div>

            <div className="bg-white/5 p-5 rounded-xl border border-white/10 space-y-4">
              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-purple-400 mb-1">Final Verdict</h3>
                <p className="text-base font-medium text-white leading-relaxed">{result.recommendation}</p>
              </div>
              <div className="pt-4 border-t border-white/5">
                <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1">Observation</h4>
                <p className="text-xs text-white/70 leading-relaxed italic">
                  "{result.summary}"
                </p>
              </div>
            </div>

            <div className="bg-purple-500/5 p-5 rounded-xl border border-purple-500/20">
              <h4 className="text-[10px] font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
                <i className="fas fa-shield-check text-purple-400"></i> Required Actions
              </h4>
              <div className="space-y-2">
                {result.nextActions.map((action, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs text-white/80">
                    <div className="w-5 h-5 bg-purple-600/20 rounded flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-purple-400">
                      {i + 1}
                    </div>
                    <span className="pt-0.5">{action}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/5">
          <div className="flex items-center gap-4 mb-4">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/20 whitespace-nowrap">Security Sequence</h4>
            <div className="h-px w-full bg-white/5"></div>
          </div>
          <div className="bg-black/20 p-6 rounded-2xl border border-white/5">
             <ThreatTimeline layers={layers} />
          </div>
        </div>

        {(timerFinished || !isCooldownActive) && (
           <div className="flex justify-center mt-4">
              <button 
                onClick={handleReset}
                className="px-8 py-2.5 border border-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest text-white/50 hover:text-white hover:bg-purple-600/20 transition-all"
              >
                Start New Scan
              </button>
           </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-20">
      <CooldownOverlay 
        isActive={isCooldownActive} 
        duration={COOLDOWN_DURATION} 
        onComplete={() => setTimerFinished(true)}
      >
        {scanResult && <ResultContent result={scanResult} layers={layers} />}
      </CooldownOverlay>

      {isScanning && (
        <div className="fixed inset-0 z-[150] bg-black/90 flex flex-col items-center justify-center backdrop-blur-md animate-in fade-in">
           <div className="relative w-48 h-48 flex items-center justify-center">
              <div className="absolute inset-0 border border-purple-500/10 rounded-full animate-[spin_6s_linear_infinite]"></div>
              
              <div className="flex flex-col items-center">
                <div className="relative flex items-center justify-center w-20 h-20 bg-purple-500/5 rounded-full border border-purple-500/20">
                  <i className="fas fa-eye text-3xl text-purple-500 animate-pulse"></i>
                </div>
                <div className="mt-8 text-center">
                  <p className="text-[10px] font-bold text-white/60 tracking-[0.3em] uppercase">Scanning...</p>
                </div>
              </div>
           </div>
        </div>
      )}

      <div className="container mx-auto px-6 pt-12">
        <header className="flex justify-between items-center mb-16">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white text-lg font-black italic">V</span>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-widest text-white uppercase italic">VOID <span className="text-purple-500">CORE</span></h1>
              <p className="text-[8px] font-bold text-white/30 uppercase tracking-widest">Sentinel Security AI</p>
            </div>
          </div>
          <div className="hidden md:block opacity-30 text-right">
            <span className="text-[8px] font-bold text-purple-400 uppercase tracking-widest block">System Status: Active</span>
            <span className="text-[8px] font-bold text-white/30 uppercase tracking-widest italic block">Sentinel Layer Verified</span>
          </div>
        </header>

        <div className="max-w-4xl mx-auto">
          <main className="space-y-12">
            {!isCooldownActive && <Scanner onScan={handleScan} isScanning={isScanning} />}

            <div ref={resultsRef}>
              {scanResult && !isCritical && !isCooldownActive && (
                <div className="mt-12">
                  <div className="flex items-center gap-4 mb-8">
                     <h2 className="text-[10px] font-bold uppercase tracking-[0.4em] text-purple-500">Sentinel Scan Report</h2>
                     <div className="h-px flex-1 bg-white/5"></div>
                  </div>
                  <ResultContent result={scanResult} layers={layers} />
                </div>
              )}
            </div>
          </main>
        </div>

        <footer className="mt-32 text-center opacity-10">
          <p className="text-[8px] font-bold uppercase tracking-[0.5em] text-white">
            PROJECT VOID &copy; 2025
          </p>
        </footer>
      </div>
    </div>
  );
};

export default App;
