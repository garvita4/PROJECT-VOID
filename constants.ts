
import { SecurityLayer } from './types';

export const INITIAL_LAYERS: SecurityLayer[] = [
  { id: 1, name: 'Six Eyes Domain Scan', icon: 'fa-crosshairs', status: 'PENDING', threatDetected: false, scoreContribution: 0 },
  { id: 2, name: 'Cursed Energy Resonance', icon: 'fa-bolt-lightning', status: 'PENDING', threatDetected: false, scoreContribution: 0 },
  { id: 3, name: 'Policy Check', icon: 'fa-shield-halved', status: 'PENDING', threatDetected: false, scoreContribution: 0 },
  { id: 4, name: 'Infinity Visual Filter', icon: 'fa-fingerprint', status: 'PENDING', threatDetected: false, scoreContribution: 0 },
];

export const SCAM_KEYWORDS = [
  'bitcoin', 'cryptocurrency', 'btc', 'eth', 'usdt',
  'registration fee', 'processing fee', 'security deposit',
  'pay to apply', 'upfront payment', 'advance fee',
  'whatsapp for payment', 'telegram payment',
  'refundable deposit', 'application fee'
];

export const COOLDOWN_DURATION = 8000; // 8 seconds for Unlimited Void experience
