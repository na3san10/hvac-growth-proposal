/* Keeps text readable on whatever accent colour an agency picks. */
const rgb = h => { const m = /^#?([\da-f]{6})$/i.exec(h || ''), n = parseInt(m ? m[1] : '9fd8c3', 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const light = c => c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const isColour = h => /^#[\da-f]{6}$/i.test(h);
/* Dark or white text on the accent, whichever reads better. */
export const ink = h => (contrast(rgb(h), [12, 25, 23]) >= contrast(rgb(h), [255, 255, 255]) ? '#0c1917' : '#ffffff');
/* The accent, darkened until it reads on white paper. */
export function onPaper(h) { let c = rgb(h); while (contrast(c, [255, 255, 255]) < 4.6) c = c.map(v => Math.max(0, Math.round(v * 0.94 - 1))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
