
import React, { useState, useRef } from 'react';
import { AnalysisPayload } from '../types';

interface ScannerProps {
  onScan: (payload: AnalysisPayload) => void;
  isScanning: boolean;
  score?: number | null;
}

type InputVector = 'url' | 'text' | 'image' | 'policy';

const Scanner: React.FC<ScannerProps> = ({ onScan, isScanning, score }) => {
  const [activeVector, setActiveVector] = useState<InputVector>('url');
  const [url, setUrl] = useState('');
  const [textContent, setTextContent] = useState('');
  const [base64Image, setBase64Image] = useState<string | undefined>(undefined);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const content = activeVector === 'text' ? textContent : (activeVector === 'policy' ? 'Policy Verification Request' : 'N/A');
    onScan({ 
      url: activeVector === 'url' ? url : 'Manual Entry', 
      textContent: content,
      emailContent: '', 
      imageAltText: activeVector === 'image' ? 'Sentinel Capture' : '', 
      base64Image 
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => setBase64Image((reader.result as string).split(',')[1]);
      reader.readAsDataURL(file);
    }
  };

  const vectors = [
    { id: 'url', label: 'Domain Scan', icon: 'fa-globe' },
    { id: 'text', label: 'Cursed Text', icon: 'fa-align-left' },
    { id: 'image', label: 'Visual Filter', icon: 'fa-eye' },
    { id: 'policy', label: 'Policy Check', icon: 'fa-file-signature' }
  ];

  return (
    <div className="w-full max-w-3xl mx-auto space-y-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="w-12 h-12 bg-purple-600/10 rounded-xl flex items-center justify-center border border-purple-500/20 mb-2">
           <span className="text-purple-500 text-2xl font-black italic">V</span>
        </div>
        <h2 className="text-4xl font-black tracking-tight text-white uppercase italic">VOID SENTINEL</h2>
        <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Analyze cursed data domains</p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-2 flex flex-col md:flex-row gap-2">
        {vectors.map(v => (
          <button
            key={v.id}
            onClick={() => setActiveVector(v.id as InputVector)}
            className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-xl transition-all duration-200 text-[10px] font-bold uppercase tracking-widest ${
              activeVector === v.id 
                ? 'bg-purple-600 text-white' 
                : 'text-white/40 hover:text-white hover:bg-white/5'
            }`}
          >
            <i className={`fas ${v.icon}`}></i>
            {v.label}
          </button>
        ))}
      </div>

      <div className="relative group">
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden focus-within:border-purple-500/30 transition-colors">
          <div className="flex items-center p-4">
            <input 
              type="text"
              value={activeVector === 'url' ? url : textContent}
              onChange={(e) => activeVector === 'url' ? setUrl(e.target.value) : setTextContent(e.target.value)}
              placeholder={activeVector === 'url' ? "Enter URL..." : "Paste content here..."}
              className="w-full bg-transparent border-none outline-none text-sm text-white placeholder:text-white/20 px-4"
            />
            {(url || textContent) && (
              <button onClick={() => {setUrl(''); setTextContent('');}} className="text-white/20 hover:text-white px-2">
                <i className="fas fa-times-circle"></i>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <button
          onClick={handleSubmit}
          disabled={isScanning}
          className="px-12 py-4 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 flex items-center gap-3"
        >
          {isScanning ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-bolt-lightning"></i>}
          {isScanning ? 'Processing Domain...' : 'Initiate Sentinel Scan'}
        </button>

        {activeVector === 'image' && (
          <div className="flex flex-col items-center gap-3 animate-in fade-in">
             <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
             <button 
               onClick={() => fileInputRef.current?.click()}
               className="text-[10px] font-bold text-purple-400 hover:text-purple-300 uppercase tracking-widest"
             >
               {fileName ? `File: ${fileName}` : "Upload visual evidence"}
             </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Scanner;
