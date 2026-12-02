// One-click looks. They change colours and shapes only, never content or logo.

const base = { mode: 'single', gradientType: 'linear', angle: 135, fg2: '#1d46a3', bg: '#ffffff', transparent: false, customEyes: false, frame: '#1d46a3', ball: '#e2702f' };

export const TEMPLATES = [
  {
    name: 'QR.co Classic',
    colors: { ...base, fg: '#1d46a3', customEyes: true, frame: '#1d46a3', ball: '#e2702f' },
    shapes: { body: 'fluid', frame: 'rounded', ball: 'rounded' },
  },
  {
    name: 'Sunset',
    colors: { ...base, mode: 'gradient', fg: '#e2702f', fg2: '#ac4e18', angle: 135 },
    shapes: { body: 'dots', frame: 'circle', ball: 'circle' },
  },
  {
    name: 'Ink',
    colors: { ...base, fg: '#140c09' },
    shapes: { body: 'square', frame: 'square', ball: 'square' },
  },
  {
    name: 'Ocean',
    colors: { ...base, mode: 'gradient', fg: '#1d46a3', fg2: '#1f8fb5', angle: 45 },
    shapes: { body: 'classy', frame: 'leaf', ball: 'leaf' },
  },
  {
    name: 'Cream',
    colors: { ...base, fg: '#140c09', bg: '#f6f1ea', customEyes: true, frame: '#140c09', ball: '#e2702f' },
    shapes: { body: 'soft', frame: 'soft', ball: 'soft' },
  },
  {
    name: 'Forest',
    colors: { ...base, mode: 'gradient', gradientType: 'radial', fg: '#2b7a55', fg2: '#0f3b2a' },
    shapes: { body: 'vbars', frame: 'rounded', ball: 'circle' },
  },
  {
    name: 'Liquid',
    colors: { ...base, mode: 'gradient', fg: '#140c09', fg2: '#1d46a3', angle: 90 },
    shapes: { body: 'liquid', frame: 'squircle', ball: 'squircle' },
  },
  {
    name: 'Sparkle',
    colors: { ...base, fg: '#1d46a3', customEyes: true, frame: '#1d46a3', ball: '#e2702f' },
    shapes: { body: 'sparkle', frame: 'rounded', ball: 'star' },
  },
  {
    name: 'Bubbles',
    colors: { ...base, fg: '#ac4e18', customEyes: true, frame: '#e2702f', ball: '#ac4e18' },
    shapes: { body: 'bubbles', frame: 'dotted', ball: 'clover' },
  },
  {
    name: 'Retro',
    colors: { ...base, fg: '#2d2a26', bg: '#f6f1ea', customEyes: true, frame: '#2d2a26', ball: '#e2702f' },
    shapes: { body: 'pixels', frame: 'cut', ball: 'cut' },
  },
  {
    name: 'Royal',
    colors: { ...base, mode: 'gradient', fg: '#4b2a8a', fg2: '#1d46a3', angle: 45 },
    shapes: { body: 'chain', frame: 'circle', ball: 'circle' },
  },
  {
    name: 'Mint',
    colors: { ...base, fg: '#0f5e57', bg: '#ecf8f4', customEyes: true, frame: '#0f5e57', ball: '#e2702f' },
    shapes: { body: 'smooth', frame: 'leafAlt', ball: 'leafAlt' },
  },
];
