import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCachedTexture(
  key: string,
  size: number,
  colorSpace: THREE.ColorSpace,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tex.userData.shared = true;

  textureCache.set(key, tex);
  return tex;
}

/**
 * Soft longitudinal botanical petal veins + gradient shading.
 * UV y=0 is petal base (claw), UV y=1 is petal outer rim.
 */
export function getPetalSurfaceMap(): THREE.CanvasTexture {
  return makeCachedTexture('atelier-petal-surface', 256, THREE.SRGBColorSpace, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, s, 0, 0);
    grad.addColorStop(0, '#c8c4c2'); // Deeper inner throat
    grad.addColorStop(0.28, '#efefef');
    grad.addColorStop(0.85, '#ffffff');
    grad.addColorStop(1, '#fcfaf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Subtle longitudinal botanical veins radiating from base
    ctx.save();
    for (let i = 0; i < 34; i++) {
      const t = i / 33;
      const startX = s * (0.42 + t * 0.16);
      const endX = s * (0.06 + t * 0.88);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(180,165,165,0.13)' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = i % 4 === 0 ? 1.5 : 0.85;
      ctx.beginPath();
      ctx.moveTo(startX, s);
      ctx.quadraticCurveTo((startX + endX) * 0.5, s * 0.48, endX, 4);
      ctx.stroke();
    }
    ctx.restore();
  });
}

export function getPetalBumpMap(): THREE.CanvasTexture {
  return makeCachedTexture('atelier-petal-bump', 256, THREE.NoColorSpace, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const startX = s * (0.42 + t * 0.16);
      const endX = s * (0.04 + t * 0.92);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(220,220,220,0.22)' : 'rgba(55,55,55,0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(startX, s);
      ctx.quadraticCurveTo((startX + endX) * 0.5, s * 0.5, endX, 0);
      ctx.stroke();
    }
  });
}

/** Speckled throat map for lilies, orchids & alstroemeria */
export function getSpeckledPetalMap(): THREE.CanvasTexture {
  return makeCachedTexture('atelier-petal-speckled', 256, THREE.SRGBColorSpace, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, s, 0, 0);
    grad.addColorStop(0, '#d8cfb8');
    grad.addColorStop(0.45, '#f6f3f2');
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Botanical crimson-plum speckles concentrated in lower 65%
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 65; i++) {
      const u = 0.22 + rand() * 0.56;
      const v = 0.14 + rand() * 0.52;
      const r = 1.2 + rand() * 2.5;
      ctx.fillStyle = `rgba(115, 28, 56, ${0.28 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(u * s, s - v * s, r * 0.75, r * 1.4, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Fibonacci phyllotaxis seed disc for sunflowers */
export function getSunflowerDiscMap(): THREE.CanvasTexture {
  return makeCachedTexture('atelier-sunflower-disc', 256, THREE.SRGBColorSpace, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, s * 0.5);
    bg.addColorStop(0, '#3a2210');
    bg.addColorStop(0.65, '#4b2d16');
    bg.addColorStop(0.88, '#6e451b');
    bg.addColorStop(1, '#4c3214');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    const golden = Math.PI * (3 - Math.sqrt(5));
    const count = 260;
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(i / count) * (s * 0.46);
      const a = i * golden;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const isOuter = i > count * 0.62;
      ctx.fillStyle = isOuter ? '#9f6b24' : '#2a1609';
      ctx.beginPath();
      ctx.arc(x, y, isOuter ? 3.1 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function getWrappingPaperTexture(
  pattern: 'matte' | 'textured' | 'kraft' | 'floral_film'
): THREE.CanvasTexture {
  return makeCachedTexture(`atelier-paper-${pattern}`, 256, THREE.SRGBColorSpace, (ctx, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, s, s);

    let seed = pattern === 'kraft' ? 42 : pattern === 'floral_film' ? 99 : 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    if (pattern === 'kraft') {
      for (let i = 0; i < 420; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const len = 4 + rand() * 14;
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(92,62,34,0.14)' : 'rgba(255,240,215,0.12)';
        ctx.lineWidth = 0.8 + rand() * 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * len, y + (rand() - 0.5) * len);
        ctx.stroke();
      }
    } else if (pattern === 'textured') {
      ctx.strokeStyle = 'rgba(180,170,160,0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < s; i += 5) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(s, i);
        ctx.stroke();
      }
    } else if (pattern === 'floral_film') {
      // Delicate botanical gold-white filigree blossoms on translucent paper
      ctx.strokeStyle = 'rgba(214, 184, 117, 0.36)';
      ctx.lineWidth = 1.1;
      for (let k = 0; k < 14; k++) {
        const cx = 20 + rand() * (s - 40);
        const cy = 20 + rand() * (s - 40);
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            cx + Math.cos(ang) * 7,
            cy + Math.sin(ang) * 7,
            4.5,
            2.4,
            ang,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
      }
    } else {
      // Matte fine grain
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(rand() * s, rand() * s, 2, 2);
      }
    }
  });
}

export function getOakWoodTexture(): THREE.CanvasTexture {
  return makeCachedTexture('atelier-oak-wood', 512, THREE.SRGBColorSpace, (ctx, s) => {
    ctx.fillStyle = '#7c583e';
    ctx.fillRect(0, 0, s, s);
    let seed = 88;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 120; i++) {
      const y = rand() * s;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(54,34,20,0.22)' : 'rgba(155,115,82,0.16)';
      ctx.lineWidth = 1 + rand() * 3.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.33, y + (rand() - 0.5) * 14, s * 0.66, y + (rand() - 0.5) * 14, s, y);
      ctx.stroke();
    }
  }, 2, 2);
}

export function getHerringboneFloorTexture(): THREE.CanvasTexture {
  return makeCachedTexture('atelier-herringbone-floor', 512, THREE.SRGBColorSpace, (ctx, s) => {
    ctx.fillStyle = '#684a36';
    ctx.fillRect(0, 0, s, s);
    const plankW = 64;
    const plankH = 24;
    const tones = ['#6e4f39', '#7b5840', '#634632', '#73533d', '#5c402d'];
    let idx = 0;
    for (let y = -plankW; y < s + plankW; y += plankH) {
      for (let x = -plankW; x < s + plankW; x += plankW) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(((idx % 2) === 0 ? 1 : -1) * (Math.PI / 4));
        ctx.fillStyle = tones[idx % tones.length];
        ctx.fillRect(0, 0, plankW - 2, plankH - 2);
        ctx.strokeStyle = 'rgba(32,20,12,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0, 0, plankW - 2, plankH - 2);
        ctx.restore();
        idx++;
      }
    }
  }, 3, 3);
}

/**
 * Generates a bespoke botanical gift card texture with Persian calligraphy message.
 */
export function createMessageCardTexture(messageText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm textured ivory cardstock
    ctx.fillStyle = '#faf3e6';
    ctx.fillRect(0, 0, 512, 340);

    // Double gold hairline border
    ctx.strokeStyle = '#c8a65a';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 476, 304);
    ctx.strokeStyle = 'rgba(200,166,90,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, 460, 288);

    // Delicate botanical corner sprig
    ctx.strokeStyle = '#7e9983';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, 62);
    ctx.quadraticCurveTo(64, 46, 92, 44);
    ctx.stroke();
    ctx.fillStyle = '#d99bb1';
    ctx.beginPath();
    ctx.arc(92, 44, 5, 0, Math.PI * 2);
    ctx.fill();

    // Header
    ctx.fillStyle = '#8b6e42';
    ctx.font = '600 20px Vazirmatn, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('تقدیم با عشق', 256, 76);

    // Wrapped Persian body text
    const text = (messageText || 'برای لبخند تو، دسته‌گلی از میان ستاره‌ها').trim();
    ctx.fillStyle = '#2d2438';
    ctx.font = '500 24px Vazirmatn, sans-serif';
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const next = current ? `${current} ${w}` : w;
      if (ctx.measureText(next).width > 390 && current) {
        lines.push(current);
        current = w;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);

    const visibleLines = lines.slice(0, 4);
    const startY = 160 - ((visibleLines.length - 1) * 34) / 2;
    visibleLines.forEach((line, idx) => {
      ctx.fillText(line, 256, startY + idx * 36);
    });

    // Signature footer
    ctx.fillStyle = '#9a7a88';
    ctx.font = '400 17px Vazirmatn, sans-serif';
    ctx.fillText('مبین و زهرا', 256, 290);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
