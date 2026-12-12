// Tidebound Abyss — all canvas rendering. Pure drawing: reads game state G,
// registers clickable rectangles into G.hits as {x,y,w,h,action,data}.
import { CARDS, RELICS, defOf } from './cards.js';

export const W = 1280, H = 720;
const RARITY = { starter: '#9fb7c9', common: '#cfe3ee', uncommon: '#57c8e8', rare: '#f2c14e' };
const TYPE_COLOR = { Attack: '#e86a5e', Skill: '#57b8e8', Power: '#b98fe8' };
const NODE_STYLE = {
  battle: { icon: '⚔', color: '#e86a5e', label: 'Battle' },
  elite: { icon: '★', color: '#f2a03d', label: 'Elite' },
  rest: { icon: '♥', color: '#6fd88f', label: 'Rest' },
  shop: { icon: '$', color: '#f2c14e', label: 'Shop' },
  event: { icon: '?', color: '#b98fe8', label: 'Event' },
  boss: { icon: '☠', color: '#ff4d6d', label: 'BOSS' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'center', bold = true) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${bold ? '700 ' : ''}${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) {
    if (ctx.measureText(line ? line + ' ' + w : w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, 'center', false));
  return lines.length;
}
function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }

// ---------------------------------------------------------------- background
const bubbles = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 173) % W, y: (i * 251) % H, r: 1 + (i % 5), sp: 12 + (i % 7) * 6, ph: i * 1.7,
}));
const plankton = Array.from({ length: 110 }, (_, i) => ({ x: (i * 389) % W, y: (i * 197) % H, ph: i * 2.3 }));

function background(ctx, now, mood = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mood ? '#0a2e44' : '#0d3d5c');
  g.addColorStop(0.45, '#07263d'); g.addColorStop(1, '#020b16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // god rays from the surface
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 260 + Math.sin(now / 4000 + i) * 30;
    const grad = ctx.createLinearGradient(x, 0, x + 90, H);
    grad.addColorStop(0, 'rgba(120,220,255,0.13)'); grad.addColorStop(1, 'rgba(120,220,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 230, H); ctx.lineTo(x + 40, H); ctx.fill();
  }
  ctx.restore();
  // distant rock silhouettes
  ctx.fillStyle = 'rgba(4,24,40,0.85)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 60 - Math.abs(Math.sin(x * 0.011)) * 130);
  ctx.lineTo(W, H); ctx.fill();
  ctx.fillStyle = 'rgba(2,14,26,0.95)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 26 - Math.abs(Math.sin(x * 0.017 + 2)) * 62);
  ctx.lineTo(W, H); ctx.fill();
  // kelp strands swaying
  ctx.strokeStyle = 'rgba(28,110,84,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const bx = 40 + i * 150 + (i % 3) * 30, tall = 130 + (i % 4) * 45;
    ctx.beginPath(); ctx.moveTo(bx, H);
    for (let s = 1; s <= 4; s++) {
      ctx.lineTo(bx + Math.sin(now / 1600 + i + s * 0.9) * 14 * s / 4, H - tall * s / 4);
    }
    ctx.stroke();
  }
  // plankton sparkle + rising bubbles
  for (const p of plankton) {
    ctx.fillStyle = `rgba(170,240,255,${0.12 + 0.14 * (0.5 + 0.5 * Math.sin(now / 700 + p.ph))})`;
    ctx.fillRect(p.x, p.y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.lineWidth = 1.2;
  for (const b of bubbles) {
    const y = H - ((H - b.y + now / 1000 * b.sp) % (H + 30));
    const x = b.x + Math.sin(now / 900 + b.ph) * 8;
    ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- characters
function diver(ctx, x, y, s, now, flash) {
  const bob = Math.sin(now / 900) * 6;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  // lamp glow
  const glow = ctx.createRadialGradient(46, -118, 4, 46, -118, 190);
  glow.addColorStop(0, 'rgba(255,236,170,0.5)'); glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(46, -118, 190, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,236,170,0.10)';
  ctx.beginPath(); ctx.moveTo(46, -118); ctx.lineTo(300, -60); ctx.lineTo(300, 40); ctx.fill();
  const suit = flash > 0 ? '#ff8a7a' : '#d98a3d', dark = flash > 0 ? '#e86a5e' : '#8a5426';
  // legs + flippers
  ctx.strokeStyle = dark; ctx.lineWidth = 17; ctx.lineCap = 'round';
  const kick = Math.sin(now / 500) * 12;
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-22, -8 + kick * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -52); ctx.lineTo(26, -10 - kick * 0.4); ctx.stroke();
  ctx.fillStyle = '#2e8fa8';
  ctx.beginPath(); ctx.ellipse(-30, -2 + kick * 0.4, 20, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(34, -4 - kick * 0.4, 20, 7, -0.4, 0, Math.PI * 2); ctx.fill();
  // torso + tank
  ctx.fillStyle = '#b8c9d4'; rr(ctx, -34, -128, 20, 74, 9); ctx.fill();
  ctx.fillStyle = suit; rr(ctx, -20, -134, 48, 88, 18); ctx.fill();
  ctx.fillStyle = dark; rr(ctx, -20, -86, 48, 12, 5); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(4, -80, 6, 0, Math.PI * 2); ctx.fill();
  // arm holding harpoon forward
  ctx.strokeStyle = suit; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(18, -118); ctx.lineTo(58, -92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -104); ctx.lineTo(44, -70); ctx.stroke();
  ctx.strokeStyle = '#d7e6ee'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(34, -108); ctx.lineTo(128, -76); ctx.stroke();
  ctx.fillStyle = '#d7e6ee';
  ctx.beginPath(); ctx.moveTo(128, -76); ctx.lineTo(108, -84); ctx.lineTo(112, -68); ctx.fill();
  // brass helmet
  const hg = ctx.createRadialGradient(-8, -168, 6, 2, -156, 44);
  hg.addColorStop(0, '#ffe2a0'); hg.addColorStop(0.6, '#d9a84e'); hg.addColorStop(1, '#8a6426');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(2, -156, 37, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d2c40'; ctx.beginPath(); ctx.arc(14, -156, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,230,255,0.75)'; ctx.beginPath(); ctx.arc(8, -164, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c9'; ctx.beginPath(); ctx.arc(40, -184, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6426'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(2, -156, 37, 0.3, 2.6); ctx.stroke();
  ctx.restore();
}

function enemyArt(ctx, e, now) {
  const s = e.scale, bob = Math.sin(now / 800 + e.x) * 5;
  ctx.save(); ctx.translate(e.x, e.y + bob); ctx.scale(s, s);
  if (e.kind === 'eel' || (e.kind === 'leviathan' && !e.noFlip)) ctx.scale(-1, 1);
  const body = e.flash > 0 ? '#ffffff' : e.hue;
  const dark = 'rgba(6,26,42,0.55)';
  ctx.lineJoin = 'round';
  if (e.kind === 'jelly' || e.kind === 'broodmother') {
    ctx.fillStyle = body; ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.arc(0, -108, 56, Math.PI, 0);
    ctx.quadraticCurveTo(56, -58, 34, -64); ctx.quadraticCurveTo(16, -50, 0, -64);
    ctx.quadraticCurveTo(-16, -50, -34, -64); ctx.quadraticCurveTo(-56, -58, -56, -108); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-18, -128, 16, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = body; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 14, -62);
      ctx.quadraticCurveTo(i * 14 + Math.sin(now / 420 + i) * 12, -26, i * 14 + Math.sin(now / 420 + i + 1) * 16, 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#10222f';
    ctx.beginPath(); ctx.arc(-16, -104, 5, 0, Math.PI * 2); ctx.arc(16, -104, 5, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'crab' || e.kind === 'brute') {
    ctx.strokeStyle = body; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(side * 44, -52 + i * 12);
      ctx.lineTo(side * (86 + i * 8), -30 + i * 16); ctx.lineTo(side * (98 + i * 8), 6); ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -72, 66, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 24, -92, 7, 0, Math.PI * 2); ctx.fill(); }
    for (const side of [-1, 1]) { // claws
      const lift = Math.sin(now / 600 + side) * 6;
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(side * 82, -116 + lift, 30, 22, side * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#07263d';
      ctx.beginPath(); ctx.moveTo(side * 104, -130 + lift); ctx.lineTo(side * 82, -112 + lift); ctx.lineTo(side * 106, -100 + lift); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-18, -122, 9, 0, Math.PI * 2); ctx.arc(18, -122, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10222f';
    ctx.beginPath(); ctx.arc(-18, -120, 4.5, 0, Math.PI * 2); ctx.arc(18, -120, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'eel') {
    ctx.strokeStyle = body; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = 90 - i * 19, py = -84 + Math.sin(now / 380 + i * 0.85) * 26;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,190,0.8)'; ctx.lineWidth = 3;
    for (let i = 1; i < 5; i++) {
      const px = 90 - i * 38, py = -84 + Math.sin(now / 380 + i * 1.7) * 26;
      ctx.beginPath(); ctx.moveTo(px, py - 16); ctx.lineTo(px - 8, py); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px - 6, py + 18); ctx.stroke();
    }
    const hy = -84 + Math.sin(now / 380) * 26;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(96, hy - 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10222f'; ctx.beginPath(); ctx.arc(99, hy - 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(104 + i * 7, hy + 8); ctx.lineTo(107 + i * 7, hy + 18); ctx.lineTo(110 + i * 7, hy + 8); ctx.fill(); }
  } else if (e.kind === 'squid') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(0, -196); ctx.quadraticCurveTo(52, -150, 42, -86);
    ctx.quadraticCurveTo(20, -66, 0, -72); ctx.quadraticCurveTo(-20, -66, -42, -86);
    ctx.quadraticCurveTo(-52, -150, 0, -196); ctx.fill();
    ctx.fillStyle = dark;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-26 + (i % 3) * 26, -160 + Math.floor(i / 3) * 30, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = body; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 11, -72);
      ctx.quadraticCurveTo(i * 16 + Math.sin(now / 400 + i) * 10, -30, i * 20 + Math.sin(now / 400 + i + 2) * 14, 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-20, -102, 11, 0, Math.PI * 2); ctx.arc(20, -102, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10222f';
    ctx.beginPath(); ctx.arc(-20, -100, 5.5, 0, Math.PI * 2); ctx.arc(20, -100, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'leviathan') {
    // coiled serpent body
    ctx.strokeStyle = body; ctx.lineWidth = 54; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const px = 150 - i * 24, py = -60 + Math.sin(i * 0.75 + now / 900) * 44 - i * 4;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(10,60,80,0.6)'; ctx.lineWidth = 54;
    ctx.setLineDash([6, 34]); ctx.stroke(); ctx.setLineDash([]);
    // dorsal fins + glow spots
    ctx.fillStyle = '#b8f4ff';
    for (let i = 1; i < 8; i++) {
      const px = 150 - i * 42, py = -60 + Math.sin(i * 1.3 + now / 900) * 44 - i * 7;
      ctx.beginPath(); ctx.moveTo(px, py - 24); ctx.lineTo(px + 12, py - 58); ctx.lineTo(px + 26, py - 22); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 8, py + 6, 5, 0, Math.PI * 2); ctx.fill();
    }
    // head
    const hy = -60 + Math.sin(now / 900) * 44;
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(168, hy, 62, 42, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(196, hy + 26, 48, 20, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(150 + i * 16, hy + 22); ctx.lineTo(157 + i * 16, hy + 44); ctx.lineTo(164 + i * 16, hy + 20); ctx.fill();
      ctx.beginPath(); ctx.moveTo(158 + i * 15, hy + 48); ctx.lineTo(164 + i * 15, hy + 30); ctx.lineTo(171 + i * 15, hy + 46); ctx.fill();
    }
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(158, hy - 20, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10222f'; ctx.beginPath(); ctx.ellipse(158, hy - 20, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
  } else { // angler + shark share a fish body
    const shark = e.kind === 'shark';
    ctx.fillStyle = body;
    ctx.beginPath(); // tail
    ctx.moveTo(58, -86); ctx.lineTo(112, -136); ctx.lineTo(104, -86); ctx.lineTo(112, -38); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -86, 82, shark ? 44 : 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-8, -58, 58, 26, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = body; // dorsal fin
    ctx.beginPath(); ctx.moveTo(6, shark ? -124 : -138); ctx.lineTo(44, shark ? -168 : -160); ctx.lineTo(58, -116); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -44, 30, 13, 0.7, 0, Math.PI * 2); ctx.fill(); // pectoral
    // mouth + teeth (facing left, toward the diver)
    ctx.fillStyle = '#3d1220';
    ctx.beginPath(); ctx.ellipse(-66, -72, 26, shark ? 15 : 24, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-88 + i * 11, -88); ctx.lineTo(-83 + i * 11, -70); ctx.lineTo(-78 + i * 11, -88); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-86 + i * 11, -54); ctx.lineTo(-81 + i * 11, -70); ctx.lineTo(-76 + i * 11, -54); ctx.fill();
    }
    ctx.fillStyle = '#10222f'; ctx.beginPath(); ctx.arc(-44, -108, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-46, -110, 2, 0, Math.PI * 2); ctx.fill();
    if (!shark) { // angler lure
      ctx.strokeStyle = body; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const sway = Math.sin(now / 600) * 8;
      ctx.beginPath(); ctx.moveTo(-30, -140); ctx.quadraticCurveTo(-70, -186, -96 + sway, -168); ctx.stroke();
      const glow = ctx.createRadialGradient(-96 + sway, -162, 2, -96 + sway, -162, 46);
      glow.addColorStop(0, 'rgba(255,240,170,0.95)'); glow.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-96 + sway, -162, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c9'; ctx.beginPath(); ctx.arc(-96 + sway, -162, 8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- cards & UI bits
function cardArt(ctx, x, y, w, h, inst) {
  const d = defOf(inst), hue = hash(inst.id);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `hsl(${hue} 55% 30%)`); g.addColorStop(1, `hsl(${(hue + 50) % 360} 65% 14%)`);
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 7); ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, 7); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { // water rings
    ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.62, 12 + i * 13, 0, Math.PI * 2); ctx.stroke();
  }
  const cx = x + w / 2, cy = y + h / 2, u = w / 120;
  ctx.strokeStyle = '#eaf7ff'; ctx.fillStyle = '#eaf7ff'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
  if (d.type === 'Attack') {
    ctx.beginPath(); ctx.moveTo(cx - 30 * u, cy + 28 * u); ctx.lineTo(cx + 22 * u, cy - 24 * u); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 34 * u, cy - 34 * u); ctx.lineTo(cx + 12 * u, cy - 30 * u); ctx.lineTo(cx + 28 * u, cy - 12 * u);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.arc(cx - 6 * u, cy + 8 * u, 30 * u, -0.4, 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx - 6 * u, cy + 8 * u, 19 * u, -0.2, 1.7); ctx.stroke();
  } else if (d.type === 'Skill') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30 * u); ctx.lineTo(cx + 26 * u, cy - 18 * u); ctx.lineTo(cx + 26 * u, cy + 6 * u);
    ctx.quadraticCurveTo(cx + 26 * u, cy + 26 * u, cx, cy + 34 * u);
    ctx.quadraticCurveTo(cx - 26 * u, cy + 26 * u, cx - 26 * u, cy + 6 * u);
    ctx.lineTo(cx - 26 * u, cy - 18 * u); ctx.closePath();
    ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = `hsl(${hue} 60% 22%)`;
    ctx.beginPath(); ctx.arc(cx, cy - 2 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(cx, cy, (10 + i * 11) * u, i * 1.1, i * 1.1 + 4.2); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, 6 * u, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawCard(ctx, x, y, w, h, inst, opts = {}) {
  const d = defOf(inst);
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h); x = 0; y = 0; }
  ctx.shadowColor = opts.glow ? 'rgba(120,230,255,0.95)' : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.glow ? 26 : 12; ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#173d57'); g.addColorStop(1, '#0a2236');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffe27a' : RARITY[d.rarity];
  ctx.lineWidth = opts.selected ? 4 : 2.5; rr(ctx, x, y, w, h, 12); ctx.stroke();
  if (opts.dim) { ctx.fillStyle = 'rgba(2,10,20,0.55)'; rr(ctx, x, y, w, h, 12); ctx.fill(); }
  const pad = w * 0.07;
  // name (shrink to fit)
  let size = w * 0.115;
  ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(d.name + (inst.up ? '+' : '')).width > w * 0.66 && size > 9) {
    size -= 0.5; ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
  }
  text(ctx, d.name + (inst.up ? '+' : ''), x + w * 0.645, y + h * 0.075, size, inst.up ? '#a8ecb0' : '#eaf7ff');
  cardArt(ctx, x + pad, y + h * 0.13, w - pad * 2, h * 0.36, inst);
  // type banner
  ctx.fillStyle = TYPE_COLOR[d.type];
  rr(ctx, x + w * 0.24, y + h * 0.505, w * 0.52, h * 0.085, h * 0.04); ctx.fill();
  text(ctx, d.type.toUpperCase(), x + w / 2, y + h * 0.55, w * 0.085, '#0a2236');
  wrap(ctx, d.text, x + w / 2, y + h * 0.66, w - pad * 2.2, Math.max(10, w * 0.093), '#d7ecf7', h * 0.085);
  // cost orb
  const cr = w * 0.14;
  const cg = ctx.createRadialGradient(x + cr * 0.7, y + cr * 0.7, 2, x + cr, y + cr, cr * 1.4);
  cg.addColorStop(0, '#b8f4ff'); cg.addColorStop(0.55, '#2e9fd8'); cg.addColorStop(1, '#14608c');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x + cr * 0.95, y + cr * 0.95, cr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(d.cost), x + cr * 0.95, y + cr * 0.98, w * 0.16, '#ffffff');
  if (opts.key) text(ctx, opts.key, x + w - pad - 4, y + h - 12, 12, 'rgba(200,235,255,0.75)', 'right');
  ctx.restore();
}

function button(ctx, G, x, y, w, h, label, action, data, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) { g.addColorStop(0, '#33505f'); g.addColorStop(1, '#1d323f'); }
  else if (opts.primary) { g.addColorStop(0, hover ? '#ffd968' : '#f2c14e'); g.addColorStop(1, '#c78f1e'); }
  else { g.addColorStop(0, hover ? '#2a6a94' : '#1d4e6e'); g.addColorStop(1, '#123850'); }
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe9a8' : 'rgba(160,225,255,0.6)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 20, opts.primary ? '#3a2a05' : '#eaf7ff');
  if (!opts.disabled) G.hits.push({ x, y, w, h, action, data });
  return hover;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,30,48,0.92)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(120,210,245,0.45)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 18); ctx.stroke();
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, frac > 0.35 ? '#e84d5e' : '#ff2e4d'); g.addColorStop(1, '#ff7a6a');
  ctx.fillStyle = g; if (frac > 0) { rr(ctx, x + 2, y + 2, (w - 4) * frac, 13, 6); ctx.fill(); }
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 9, 13, '#ffffff');
  if (block > 0) {
    ctx.fillStyle = '#2e9fd8'; ctx.beginPath(); ctx.arc(x - 4, y + 8, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), x - 4, y + 9, 14, '#ffffff');
  }
}

function statusChips(ctx, x, y, e) {
  const chips = [];
  if (e.block > 0) chips.push(['⛨ ' + e.block, '#57b8e8']);
  if (e.str) chips.push(['STR ' + e.str, '#f2a03d']);
  if (e.dex) chips.push(['DEX ' + e.dex, '#6fd88f']);
  if (e.thorns) chips.push(['THORNS ' + e.thorns, '#a8d86f']);
  if (e.vuln) chips.push(['VULN ' + e.vuln, '#e86ad8']);
  if (e.weak) chips.push(['WEAK ' + e.weak, '#b98fe8']);
  if (e.poison) chips.push(['POISON ' + e.poison, '#7fe86a']);
  let cx = x;
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  for (const [label, color] of chips) {
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(4,20,34,0.85)'; rr(ctx, cx, y, w, 20, 10); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; rr(ctx, cx, y, w, 20, 10); ctx.stroke();
    text(ctx, label, cx + w / 2, y + 11, 12, color);
    cx += w + 6;
  }
  return chips.length;
}

function intentBubble(ctx, e, now) {
  const it = e.intent; if (!it) return;
  let label, color;
  if (it.kind === 'atk') { label = `⚔ ${it.dmg + (e.str || 0)}${it.hits > 1 ? '×' + it.hits : ''}`; color = '#ff6a5e'; }
  else if (it.kind === 'block') { label = `⛨ ${it.block}`; color = '#57b8e8'; }
  else if (it.kind === 'buff') { label = `▲ STR +${it.str}`; color = '#f2a03d'; }
  else { label = '▼ ' + [it.weak ? 'WEAK ' + it.weak : '', it.vuln ? 'VULN ' + it.vuln : ''].filter(Boolean).join(' '); color = '#c99aff'; }
  const y = e.y - 218 * e.scale + Math.sin(now / 700 + e.x) * 3;
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = 'rgba(4,20,34,0.92)'; rr(ctx, e.x - w / 2, y - 19, w, 38, 19); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; rr(ctx, e.x - w / 2, y - 19, w, 38, 19); ctx.stroke();
  text(ctx, label, e.x, y + 1, 19, color);
  text(ctx, 'INTENT', e.x, y - 30, 10, 'rgba(190,230,250,0.8)');
}

function topBar(ctx, G) {
  ctx.fillStyle = 'rgba(3,18,32,0.88)'; ctx.fillRect(0, 0, W, 48);
  ctx.strokeStyle = 'rgba(120,210,245,0.35)'; ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(W, 48); ctx.stroke();
  const p = G.player;
  text(ctx, '♥', 30, 25, 22, '#ff6a7a', 'left');
  hpBar(ctx, 58, 16, 170, p.hp, p.maxHp, 0);
  text(ctx, `● ${p.gold} gold`, 252, 25, 18, '#f2c14e', 'left');
  text(ctx, `Depth ${G.floor + 1} / 11`, 400, 25, 17, '#a8d8ee', 'left');
  // relics
  let rx = 560;
  for (const id of p.relics) {
    const r = RELICS[id];
    ctx.fillStyle = 'rgba(20,60,88,0.9)'; ctx.beginPath(); ctx.arc(rx, 24, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, r.icon, rx, 25, 15, '#ffe9a8');
    G.hits.push({ x: rx - 16, y: 8, w: 32, h: 32, action: 'relic-tip', data: id });
    rx += 38;
  }
  button(ctx, G, 1010, 8, 118, 33, `Deck (${p.deck.length})`, 'deck', null, { size: 15 });
  button(ctx, G, 1140, 8, 118, 33, G.muted ? 'Sound: OFF' : 'Sound: ON', 'mute', null, { size: 15 });
}

// ---------------------------------------------------------------- screens
function drawTitle(ctx, G, now) {
  background(ctx, now);
  // leviathan silhouette, right
  ctx.save(); ctx.globalAlpha = 0.5;
  enemyArt(ctx, { kind: 'leviathan', hue: '#0e4a66', scale: 1.3, x: 770, y: 500, flash: 0, noFlip: true }, now);
  ctx.restore();
  diver(ctx, 250, 520, 1.25, now, 0);
  ctx.shadowColor = 'rgba(80,220,255,0.8)'; ctx.shadowBlur = 34;
  text(ctx, 'TIDEBOUND', W / 2, 118, 84, '#eaf9ff');
  text(ctx, 'A B Y S S', W / 2, 192, 64, '#7fe0f2');
  ctx.shadowBlur = 0;
  text(ctx, 'A deep-sea roguelike deckbuilder — chart the trench, build your deck,', W / 2, 248, 19, '#b8e2f2', 'center', false);
  text(ctx, 'and face the Leviathan waiting in the dark below.', W / 2, 274, 19, '#b8e2f2', 'center', false);
  if (G.help) {
    panel(ctx, 330, 300, 620, 330);
    text(ctx, 'HOW TO PLAY', W / 2, 332, 26, '#7fe0f2');
    const lines = [
      '• Pick a route on the chart: battles, elites, rests, shops, events — then the Boss.',
      '• In combat you have 3 Energy per turn. Click a card, then click its target.',
      '• Number keys 1–9 play cards · Space / Enter ends the turn · M mutes.',
      '• Enemy INTENT bubbles show next turn: ⚔ attack, ⛨ block, ▲ buff, ▼ debuff.',
      '• Block absorbs damage and fades each turn. Vulnerable = +50% damage taken,',
      '   Weak = −25% damage dealt, Poison ticks down through Block.',
      '• Win battles to draft 1 of 3 cards. Elites drop relics. Rest to heal or upgrade.',
      '• Death is permanent — but every dive teaches the trench something.',
    ];
    lines.forEach((l, i) => text(ctx, l, 372, 372 + i * 30, 16.5, '#d7ecf7', 'left', false));
    button(ctx, G, W / 2 - 110, 566, 220, 48, 'Back', 'help', null);
  } else {
    button(ctx, G, W / 2 - 150, 330, 300, 64, '⚓  DIVE IN', 'start', null, { primary: true, size: 28 });
    button(ctx, G, W / 2 - 150, 412, 300, 54, 'How to Play', 'help', null, { size: 21 });
    text(ctx, 'Mouse + keyboard · sound on for bubbles · a full run takes ~10 minutes', W / 2, 512, 15, 'rgba(170,220,245,0.85)', 'center', false);
  }
  text(ctx, 'Tidebound Abyss — an original entry for the make.fun roguelike deckbuilder bounty', W / 2, 692, 13, 'rgba(150,200,230,0.6)', 'center', false);
}

export function nodePos(map, f, i) {
  const col = map.floors[f];
  const x = 108 + f * 106;
  const spread = Math.min(400, col.length * 128);
  const y = col.length === 1 ? 400 : 400 - spread / 2 + (spread / (col.length - 1)) * i;
  return { x, y };
}

function drawMap(ctx, G, now) {
  background(ctx, now, 1);
  topBar(ctx, G);
  text(ctx, 'CHART THE DESCENT', 44, 92, 32, '#eaf9ff', 'left');
  text(ctx, G.map.current ? 'Choose your next room — glowing nodes are reachable.' : 'Choose where to make your first descent.', 44, 124, 17, '#a8d8ee', 'left', false);
  const map = G.map;
  // edges
  for (let f = 0; f < map.floors.length - 1; f++) {
    map.floors[f].forEach((node, i) => {
      const a = nodePos(map, f, i);
      for (const j of node.next) {
        const b = nodePos(map, f + 1, j);
        const travelled = map.visited.has(f + ':' + i) && map.visited.has((f + 1) + ':' + j);
        const reachable = map.current && map.current.f === f && map.current.i === i;
        ctx.strokeStyle = travelled ? 'rgba(255,226,122,0.95)' : reachable ? 'rgba(127,224,242,0.85)' : 'rgba(110,170,205,0.32)';
        ctx.lineWidth = travelled || reachable ? 3.5 : 2;
        ctx.setLineDash(travelled ? [] : [7, 7]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2, b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  }
  const reachableSet = new Set(G.reachable.map((r) => r.f + ':' + r.i));
  map.floors.forEach((col, f) => col.forEach((node, i) => {
    const { x, y } = nodePos(map, f, i);
    const st = NODE_STYLE[node.type];
    const isCurrent = map.current && map.current.f === f && map.current.i === i;
    const isReachable = reachableSet.has(f + ':' + i);
    const visited = map.visited.has(f + ':' + i);
    const r = node.type === 'boss' ? 38 : 27;
    if (isReachable) {
      const pulse = 1 + Math.sin(now / 320) * 0.12;
      ctx.strokeStyle = 'rgba(127,224,242,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r * pulse + 7, 0, Math.PI * 2); ctx.stroke();
    }
    const g = ctx.createRadialGradient(x - 8, y - 10, 4, x, y, r + 4);
    g.addColorStop(0, visited ? '#5a6b76' : '#1d4e6e'); g.addColorStop(1, visited ? '#2c3a42' : '#0a2a42');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffe27a' : st.color; ctx.lineWidth = isCurrent ? 4 : 2.5; ctx.stroke();
    text(ctx, st.icon, x, y + 1, node.type === 'boss' ? 34 : 24, visited && !isCurrent ? '#8aa4b4' : st.color);
    if (isCurrent) text(ctx, 'YOU', x, y - r - 14, 12, '#ffe27a');
    if (node.type === 'boss') text(ctx, 'LEVIATHAN', x, y + r + 18, 14, '#ff8aa0');
    if (isReachable) G.hits.push({ x: x - r - 6, y: y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'node', data: { f, i } });
  }));
  // depth labels + legend
  for (let f = 0; f < map.floors.length; f++) {
    text(ctx, String(f + 1), 108 + f * 106, 652, 14, 'rgba(160,215,245,0.75)');
  }
  text(ctx, 'DEPTH →', 108, 680, 13, 'rgba(160,215,245,0.6)', 'left');
  let lx = 330;
  for (const [type, st] of Object.entries(NODE_STYLE)) {
    text(ctx, st.icon, lx, 680, 17, st.color, 'left');
    text(ctx, st.label, lx + 24, 680, 14, '#cfe9f7', 'left', false);
    lx += 24 + ctx.measureText(st.label).width + 34;
    ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  }
}

function drawCombat(ctx, G, now) {
  background(ctx, now);
  topBar(ctx, G);
  const c = G.combat;
  // turn banner / log line
  text(ctx, `Turn ${c.turn}`, 44, 82, 19, '#7fe0f2', 'left');
  if (c.log) text(ctx, c.log, W / 2, 82, 17, 'rgba(215,240,252,0.92)', 'center', false);
  // diver
  diver(ctx, 205, 436, 1.05, now, c.playerFlash);
  hpBar(ctx, 118, 454, 176, G.player.hp, G.player.maxHp, 0);
  statusChips(ctx, 104, 480, { block: c.block, str: c.str, dex: c.dex, thorns: c.thorns, vuln: c.vuln, weak: c.weak, poison: 0 });
  // enemies
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    const targetable = c.selected !== null;
    if (targetable) {
      ctx.strokeStyle = `rgba(255,226,122,${0.65 + 0.35 * Math.sin(now / 200)})`; ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 92 * e.scale, 96 * e.scale, 118 * e.scale, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    enemyArt(ctx, e, now);
    intentBubble(ctx, e, now);
    const bw = Math.max(130, 150 * e.scale);
    text(ctx, e.name, e.x, e.y + 26, e.boss ? 17 : 15, e.boss ? '#ff8aa0' : '#eaf7ff');
    hpBar(ctx, e.x - bw / 2, e.y + 40, bw, e.hp, e.maxHp, 0);
    const chipsW = statusChips(ctx, e.x - bw / 2, e.y + 64, e);
    if (targetable) G.hits.push({ x: e.x - 95 * e.scale, y: e.y - 215 * e.scale, w: 190 * e.scale, h: 235 * e.scale, action: 'target', data: e.id });
  }
  if (c.selected !== null) {
    text(ctx, 'Choose a target  (Esc / right-click to cancel)', W / 2, 118, 18, '#ffe27a');
  }
  // draw / discard piles
  const pile = (x, label, count, color) => {
    ctx.fillStyle = 'rgba(10,42,66,0.92)'; rr(ctx, x, 596, 64, 88, 9); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; rr(ctx, x, 596, 64, 88, 9); ctx.stroke();
    text(ctx, '≋', x + 32, 626, 30, color);
    text(ctx, String(count), x + 32, 656, 20, '#ffffff');
    text(ctx, label, x + 32, 700, 12, '#a8d8ee');
  };
  pile(28, 'DRAW', c.drawPile.length, '#57b8e8');
  pile(W - 92, 'DISCARD', c.discard.length, '#8aa4b4');
  if (c.exhaustPile.length) text(ctx, `Exhausted: ${c.exhaustPile.length}`, W - 60, 578, 13, 'rgba(200,220,235,0.8)');
  // energy orb
  const ex = 150, ey = 640;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  eg.addColorStop(0, '#d8fbff'); eg.addColorStop(0.5, '#2e9fd8'); eg.addColorStop(1, '#0d4a70');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, 44, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey + 2, 30, '#ffffff');
  text(ctx, 'ENERGY', ex, ey + 58, 12, '#a8d8ee');
  // hand
  const n = c.hand.length, cw = 134, ch = 186;
  const spacing = n <= 1 ? 0 : Math.min(142, 760 / (n - 1));
  const startX = W / 2 - (spacing * (n - 1)) / 2 - cw / 2;
  c.hand.forEach((inst, i) => {
    const d = defOf(inst);
    const x = startX + i * spacing;
    const hover = G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= 512 && !c.busy;
    const selected = c.selected === i;
    const y = 522 - (selected ? 44 : hover ? 26 : 0) + Math.abs(i - (n - 1) / 2) * 5;
    const angle = (i - (n - 1) / 2) * 0.035;
    drawCard(ctx, x, y, cw, ch, inst, { angle, selected, glow: selected || hover, dim: d.cost > c.energy, key: String(i + 1) });
    if (!c.busy) G.hits.push({ x, y, w: cw, h: ch, action: 'card', data: i });
  });
  button(ctx, G, W - 252, 452, 196, 58, 'END TURN ▸', 'end-turn', null,
    { primary: !c.busy, disabled: c.busy, size: 22 });
  text(ctx, 'Space / Enter', W - 154, 528, 13, 'rgba(170,220,245,0.8)', 'center', false);
}

function drawReward(ctx, G, now) {
  background(ctx, now, 1); topBar(ctx, G);
  const r = G.reward;
  panel(ctx, 190, 92, 900, 540);
  text(ctx, r.boss ? 'THE LEVIATHAN FALLS!' : 'VICTORY!', W / 2, 140, 40, '#ffe27a');
  text(ctx, `You salvage ● ${r.gold} gold from the wreckage.`, W / 2, 184, 19, '#f2c14e', 'center', false);
  if (r.relic) {
    const rel = RELICS[r.relic];
    text(ctx, `Relic claimed: ${rel.icon} ${rel.name} — ${rel.text}`, W / 2, 218, 18, '#a8ecb0', 'center', false);
  }
  text(ctx, 'Choose a card to add to your deck:', W / 2, 256, 19, '#d7ecf7', 'center', false);
  r.cards.forEach((inst, i) => {
    const x = W / 2 - 285 + i * 205, y = 286;
    const hover = G.mouse.x >= x && G.mouse.x <= x + 180 && G.mouse.y >= y && G.mouse.y <= y + 250;
    drawCard(ctx, x, y - (hover ? 12 : 0), 180, 250, inst, { glow: hover });
    G.hits.push({ x, y, w: 180, h: 250, action: 'reward-card', data: i });
  });
  button(ctx, G, W / 2 - 110, 560, 220, 50, 'Skip card', 'reward-skip', null, { size: 19 });
}

function drawRest(ctx, G, now) {
  background(ctx, now, 1); topBar(ctx, G);
  diver(ctx, 240, 520, 1.15, now, 0);
  panel(ctx, 420, 130, 620, 430);
  text(ctx, 'A QUIET GROTTO', 730, 180, 34, '#a8ecb0');
  text(ctx, 'Bioluminescent moss. A moment to breathe.', 730, 220, 17, '#b8e2f2', 'center', false);
  const heal = Math.floor(G.player.maxHp * 0.3);
  button(ctx, G, 500, 262, 460, 76, `♥  Rest — heal ${heal} HP`, 'rest-heal', null, { size: 22 });
  text(ctx, `(${G.player.hp} → ${Math.min(G.player.maxHp, G.player.hp + heal)} HP)`, 730, 356, 15, '#a8d8ee', 'center', false);
  button(ctx, G, 500, 392, 460, 76, '⬆  Upgrade a card', 'rest-upgrade', null, { size: 22 });
  button(ctx, G, 600, 492, 260, 48, 'Leave', 'leave-node', null, { size: 18 });
}

function drawShop(ctx, G, now) {
  background(ctx, now, 1); topBar(ctx, G);
  const s = G.shop;
  text(ctx, 'THE SUNKEN BAZAAR', W / 2, 92, 34, '#f2c14e');
  text(ctx, '“Everything must go — the tide is coming in.”', W / 2, 128, 17, '#b8e2f2', 'center', false);
  s.cards.forEach((slot, i) => {
    const x = 150 + i * 215, y = 168;
    if (slot.sold) {
      ctx.fillStyle = 'rgba(10,42,66,0.6)'; rr(ctx, x, y, 190, 264, 12); ctx.fill();
      text(ctx, 'SOLD', x + 95, y + 132, 30, '#8aa4b4');
    } else {
      const afford = G.player.gold >= slot.price;
      drawCard(ctx, x, y, 190, 264, slot.inst, { dim: !afford });
      text(ctx, `● ${slot.price}`, x + 95, y + 292, 22, afford ? '#f2c14e' : '#e86a5e');
      if (afford) G.hits.push({ x, y, w: 190, h: 264, action: 'shop-card', data: i });
    }
  });
  // relic + removal column
  const rx = 830;
  panel(ctx, rx, 168, 360, 150);
  if (s.relic && !s.relic.sold) {
    const rel = RELICS[s.relic.id], afford = G.player.gold >= s.relic.price;
    text(ctx, `${rel.icon} ${rel.name}`, rx + 180, 202, 23, '#ffe9a8');
    wrap(ctx, rel.text, rx + 180, 236, 320, 16, '#d7ecf7', 22);
    button(ctx, G, rx + 80, 262, 200, 44, `Buy ● ${s.relic.price}`, 'shop-relic', null, { size: 18, disabled: !afford });
  } else text(ctx, 'Relic sold', rx + 180, 243, 20, '#8aa4b4');
  panel(ctx, rx, 338, 360, 150);
  text(ctx, '✂ Card Removal', rx + 180, 372, 23, '#eaf7ff');
  text(ctx, 'Thin your deck. The bazaar keeps the card.', rx + 180, 404, 15, '#b8e2f2', 'center', false);
  if (!s.removed) {
    button(ctx, G, rx + 80, 428, 200, 44, `Remove ● ${s.removePrice}`, 'shop-remove', null,
      { size: 18, disabled: G.player.gold < s.removePrice });
  } else text(ctx, 'Done — one per visit.', rx + 180, 450, 16, '#8aa4b4');
  button(ctx, G, W / 2 - 130, 560, 260, 56, 'Leave shop ▸', 'leave-node', null, { primary: true, size: 21 });
  if (G.message) text(ctx, G.message, W / 2, 648, 17, '#ffe27a');
}

function drawEvent(ctx, G, now) {
  background(ctx, now, 1); topBar(ctx, G);
  const ev = G.event;
  panel(ctx, 290, 120, 700, 470);
  text(ctx, '?', W / 2, 176, 54, '#c99aff');
  text(ctx, ev.title, W / 2, 232, 32, '#eaf9ff');
  wrap(ctx, ev.text, W / 2, 286, 600, 18, '#d7ecf7', 27);
  ev.choices.forEach((ch, i) => {
    const y = 392 + i * 86;
    button(ctx, G, 390, y, 500, 64, ch.label, 'event-choice', i, { size: 19 });
    text(ctx, ch.desc, W / 2, y + 76, 14, 'rgba(170,220,245,0.85)', 'center', false);
  });
  if (G.message) text(ctx, G.message, W / 2, 640, 18, '#ffe27a');
}

function drawPick(ctx, G, now) {
  background(ctx, now, 1); topBar(ctx, G);
  text(ctx, G.pick.title, W / 2, 88, 30, '#eaf9ff');
  const deck = G.player.deck, cw = 124, ch = 172, cols = 8;
  deck.forEach((inst, i) => {
    const x = 92 + (i % cols) * 140, y = 122 + Math.floor(i / cols) * 186;
    const eligible = G.pick.mode !== 'upgrade' || !inst.up;
    drawCard(ctx, x, y, cw, ch, inst, { dim: !eligible });
    if (eligible) G.hits.push({ x, y, w: cw, h: ch, action: 'pick-card', data: i });
  });
  button(ctx, G, W / 2 - 100, 662, 200, 44, 'Cancel', 'pick-cancel', null, { size: 18 });
}

function drawEnd(ctx, G, now, victory) {
  background(ctx, now, victory ? 0 : 1);
  if (victory) {
    ctx.save(); ctx.globalAlpha = 0.35;
    enemyArt(ctx, { kind: 'leviathan', hue: '#0e4a66', scale: 1.15, x: 800, y: 540, flash: 0, noFlip: true }, now);
    ctx.restore();
    diver(ctx, 300, 540, 1.3, now, 0);
  }
  ctx.shadowColor = victory ? 'rgba(255,210,90,0.85)' : 'rgba(255,80,100,0.7)'; ctx.shadowBlur = 30;
  text(ctx, victory ? 'THE ABYSS YIELDS' : 'CLAIMED BY THE DEEP', W / 2, 170, 58, victory ? '#ffe27a' : '#ff8aa0');
  ctx.shadowBlur = 0;
  text(ctx, victory
    ? 'You surface at dawn, pockets heavy, the trench quiet behind you.'
    : 'Your lamp fades. Somewhere below, something keeps your deck.', W / 2, 228, 19, '#d7ecf7', 'center', false);
  const s = G.stats;
  panel(ctx, 440, 272, 400, 210);
  const rows = [
    ['Depth reached', `${G.floor + 1} / 11`],
    ['Enemies defeated', String(s.kills)],
    ['Cards played', String(s.cardsPlayed)],
    ['Deck size', String(G.player.deck.length)],
    ['Relics claimed', String(G.player.relics.length)],
    ['Gold held', `● ${G.player.gold}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 486, 312 + i * 30, 17, '#a8d8ee', 'left', false);
    text(ctx, v, 794, 312 + i * 30, 17, '#ffffff', 'right');
  });
  button(ctx, G, W / 2 - 150, 528, 300, 62, victory ? 'Dive again' : 'Dive again', 'restart', null, { primary: true, size: 25 });
}

function drawDeckOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(1,8,16,0.82)'; ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK (${G.player.deck.length} cards)`, W / 2, 56, 30, '#eaf9ff');
  const counts = {};
  for (const inst of G.player.deck) {
    const key = inst.id + (inst.up ? '+' : '');
    counts[key] = (counts[key] || 0) + 1;
  }
  const entries = Object.entries(counts);
  const cw = 124, ch = 172, cols = 8;
  entries.forEach(([key, n], i) => {
    const up = key.endsWith('+'), id = up ? key.slice(0, -1) : key;
    const x = 92 + (i % cols) * 140, y = 92 + Math.floor(i / cols) * 196;
    drawCard(ctx, x, y, cw, ch, { id, up });
    if (n > 1) {
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x + cw - 4, y + 4, 16, 0, Math.PI * 2); ctx.fill();
      text(ctx, '×' + n, x + cw - 4, y + 5, 15, '#3a2a05');
    }
  });
  button(ctx, G, W / 2 - 100, 656, 200, 46, 'Close', 'deck-close', null, { size: 18 });
}

export function draw(ctx, G, now) {
  G.hits = [];
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  switch (G.screen) {
    case 'title': drawTitle(ctx, G, now); break;
    case 'map': drawMap(ctx, G, now); break;
    case 'combat': drawCombat(ctx, G, now); break;
    case 'reward': drawReward(ctx, G, now); break;
    case 'rest': drawRest(ctx, G, now); break;
    case 'shop': drawShop(ctx, G, now); break;
    case 'event': drawEvent(ctx, G, now); break;
    case 'pick': drawPick(ctx, G, now); break;
    case 'victory': drawEnd(ctx, G, now, true); break;
    case 'over': drawEnd(ctx, G, now, false); break;
  }
  // particles + floating combat text
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
    text(ctx, f.text, f.x, f.y, f.size || 26, f.color);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  if (G.banner && G.banner.t > 0) {
    ctx.globalAlpha = Math.min(1, G.banner.t);
    ctx.shadowColor = 'rgba(80,220,255,0.9)'; ctx.shadowBlur = 26;
    text(ctx, G.banner.text, W / 2, 300, 54, '#eaf9ff');
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (G.deckView) { G.hits = []; drawDeckOverlay(ctx, G); }
  if (G.tooltip) {
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(G.tooltip).width + 24;
    const x = Math.min(W - w - 8, Math.max(8, G.mouse.x + 14)), y = G.mouse.y + 22;
    ctx.fillStyle = 'rgba(4,24,40,0.96)'; rr(ctx, x, y, w, 34, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.8)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, 34, 9); ctx.stroke();
    text(ctx, G.tooltip, x + w / 2, y + 18, 15, '#ffe9a8', 'center', false);
  }
}
