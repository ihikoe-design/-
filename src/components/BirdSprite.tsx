import React, { useEffect, useState } from 'react';
import { getBirdStageInfo } from '../game/types';

const processedCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

/**
 * Removes solid white background pixels connected to the outer borders
 * (plus optional interior seed coordinates) while preserving white feathers
 * enclosed inside dark ink outlines.
 */
function stripWhiteBackground(
  url: string,
  extraSeeds?: Array<[number, number]>
): Promise<string> {
  const cacheKey = url;
  const cached = processedCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightCache.get(cacheKey);
  if (pending) return pending;

  const promise = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const imageData = ctx.getImageData(0, 0, size, size);
        const data = imageData.data;

        const visited = new Uint8Array(size * size);
        const queue = new Int32Array(size * size);
        let head = 0;
        let tail = 0;

        const isNearWhite = (idx: number): boolean => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          // High brightness and low saturation identifies the flat #FFFFFF backdrop
          const max = r > g ? (r > b ? r : b) : g > b ? g : b;
          const min = r < g ? (r < b ? r : b) : g < b ? g : b;
          return r >= 232 && g >= 232 && b >= 232 && max - min <= 26;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= size || y < 0 || y >= size) return;
          const idx = y * size + x;
          if (visited[idx]) return;
          if (!isNearWhite(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        // Seed all 4 outer edges
        for (let x = 0; x < size; x++) {
          enqueue(x, 0);
          enqueue(x, size - 1);
        }
        for (let y = 0; y < size; y++) {
          enqueue(0, y);
          enqueue(size - 1, y);
        }

        // Seed optional interior pure-white gaps between tail/limbs
        if (extraSeeds) {
          for (const [nx, ny] of extraSeeds) {
            const sx = Math.round(nx * (size - 1));
            const sy = Math.round(ny * (size - 1));
            enqueue(sx, sy);
          }
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % size;
          const y = (idx - x) / size;
          data[idx * 4 + 3] = 0;

          if (x > 0) enqueue(x - 1, y);
          if (x < size - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < size - 1) enqueue(x, y + 1);
        }

        // Soften 1px fringe adjacent to removed background to prevent white halos
        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const idx = y * size + x;
            if (visited[idx]) continue;
            const neighborRemoved =
              visited[idx - 1] || visited[idx + 1] || visited[idx - size] || visited[idx + size];
            if (neighborRemoved) {
              const p = idx * 4;
              const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
              if (lum > 205) {
                data[p + 3] = Math.round(data[p + 3] * 0.35);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        processedCache.set(cacheKey, resultUrl);
        resolve(resultUrl);
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => reject(new Error('Failed to load bird sprite'));
    img.src = url;
  });

  inFlightCache.set(cacheKey, promise);
  return promise;
}

interface BirdSpriteProps {
  level: number;
  className?: string;
  alt?: string;
  dropShadow?: boolean;
}

export const BirdSprite: React.FC<BirdSpriteProps> = ({
  level,
  className = '',
  alt,
  dropShadow = true,
}) => {
  const stage = getBirdStageInfo(level);
  const [src, setSrc] = useState<string>(() => processedCache.get(stage.imageUrl) || '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const cached = processedCache.get(stage.imageUrl);
    if (cached) {
      setSrc(cached);
      setFailed(false);
      return;
    }
    setFailed(false);
    stripWhiteBackground(stage.imageUrl, stage.extraSeeds)
      .then((cutout) => {
        if (active) setSrc(cutout);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [stage.imageUrl, stage.extraSeeds]);

  if (failed || !src) {
    // Graceful inline SVG mascot fallback (Zero-Broken-Image Policy)
    return (
      <svg
        viewBox="0 0 120 120"
        className={className}
        role="img"
        aria-label={alt || stage.name}
      >
        <ellipse cx="60" cy="66" rx="36" ry="34" fill={stage.accentHex} stroke="#2D1F14" strokeWidth="5" />
        <circle cx="72" cy="54" r="6" fill="#2D1F14" />
        <circle cx="74" cy="52" r="2" fill="#FFFFFF" />
        <polygon points="88,60 108,66 88,74" fill="#F97316" stroke="#2D1F14" strokeWidth="4" strokeLinejoin="round" />
        <path d="M36 68 Q20 56 32 46 Q46 58 48 70" fill="#FFFDF7" opacity="0.55" stroke="#2D1F14" strokeWidth="4" />
      </svg>
    );
  }

  return (
    <img
      src={src}
      alt={alt || stage.name}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setFailed(true)}
      className={`select-none object-contain ${dropShadow ? 'drop-shadow-[0_10px_12px_rgba(45,31,20,0.28)]' : ''} ${className}`}
    />
  );
};
