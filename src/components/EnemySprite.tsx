import React from 'react';
import { EnemyKind } from '../game/types';

interface EnemySpriteProps {
  kind: EnemyKind;
  name: string;
  className?: string;
}

export const EnemySprite: React.FC<EnemySpriteProps> = ({ kind, name, className = '' }) => {
  return (
    <svg
      viewBox="0 0 180 180"
      className={`select-none drop-shadow-[0_10px_12px_rgba(45,31,20,0.26)] ${className}`}
      role="img"
      aria-label={name}
    >
      {kind === 'slime' && (
        <g>
          <path
            d="M30 128 C26 78, 56 44, 90 44 C124 44, 154 78, 150 128 C148 152, 122 158, 90 158 C58 158, 32 152, 30 128 Z"
            fill="#34D399"
            stroke="#2D1F14"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M46 130 C44 106, 62 66, 90 66 C118 66, 134 106, 132 130 C130 144, 114 148, 90 148 C66 148, 48 144, 46 130 Z"
            fill="#6EE7B7"
            opacity="0.55"
          />
          <ellipse cx="64" cy="70" rx="14" ry="8" fill="#FFFFFF" opacity="0.7" transform="rotate(-24 64 70)" />
          {/* Mischievous eyes looking left toward the bird */}
          <ellipse cx="68" cy="108" rx="9" ry="12" fill="#2D1F14" />
          <circle cx="65" cy="103" r="3.5" fill="#FFFFFF" />
          <ellipse cx="102" cy="108" rx="9" ry="12" fill="#2D1F14" />
          <circle cx="99" cy="103" r="3.5" fill="#FFFFFF" />
          <path d="M56 92 L76 98 M114 92 L94 98" stroke="#2D1F14" strokeWidth="6" strokeLinecap="round" />
          <path d="M72 130 Q85 140 98 130" fill="none" stroke="#2D1F14" strokeWidth="5.5" strokeLinecap="round" />
          <ellipse cx="52" cy="122" rx="8" ry="5" fill="#F43F5E" opacity="0.45" />
          <ellipse cx="118" cy="122" rx="8" ry="5" fill="#F43F5E" opacity="0.45" />
        </g>
      )}

      {kind === 'mushroom' && (
        <g>
          {/* Stem body */}
          <path
            d="M58 98 L122 98 L128 146 C128 156, 110 160, 90 160 C70 160, 52 156, 52 146 Z"
            fill="#FEF3C7"
            stroke="#2D1F14"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {/* Cap */}
          <path
            d="M24 102 C22 50, 54 28, 90 28 C126 28, 158 50, 156 102 Z"
            fill="#F472B6"
            stroke="#2D1F14"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {/* White polka dots */}
          <circle cx="56" cy="70" r="11" fill="#FFFDF7" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="98" cy="54" r="13" fill="#FFFDF7" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="128" cy="78" r="9" fill="#FFFDF7" stroke="#2D1F14" strokeWidth="4" />
          {/* Eyes & mouth */}
          <circle cx="72" cy="124" r="8" fill="#2D1F14" />
          <circle cx="69" cy="121" r="3" fill="#FFFFFF" />
          <circle cx="104" cy="124" r="8" fill="#2D1F14" />
          <circle cx="101" cy="121" r="3" fill="#FFFFFF" />
          <path d="M80 142 Q88 134 96 142" fill="none" stroke="#2D1F14" strokeWidth="5" strokeLinecap="round" />
          <path d="M62 110 L78 115 M114 110 L98 115" stroke="#2D1F14" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {kind === 'crow' && (
        <g>
          {/* Back wing */}
          <path d="M124 88 Q166 56 164 102 Q152 118 124 116 Z" fill="#1E293B" stroke="#2D1F14" strokeWidth="6" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="96" cy="106" rx="44" ry="48" fill="#475569" stroke="#2D1F14" strokeWidth="7" />
          {/* Feet */}
          <path d="M80 150 L72 164 M84 150 L84 166 M108 150 L102 164 M112 150 L114 166" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
          {/* Red scarf bandit */}
          <path d="M56 116 Q96 130 136 114 L132 132 Q96 146 56 130 Z" fill="#EF4444" stroke="#2D1F14" strokeWidth="5" strokeLinejoin="round" />
          {/* Beak pointing left */}
          <polygon points="56,92 22,102 58,112" fill="#FBBF24" stroke="#2D1F14" strokeWidth="6" strokeLinejoin="round" />
          {/* Fierce silly eye */}
          <circle cx="72" cy="84" r="11" fill="#FEF08A" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="69" cy="85" r="5" fill="#2D1F14" />
          <path d="M58 70 L84 78" stroke="#2D1F14" strokeWidth="6" strokeLinecap="round" />
          {/* Tufts */}
          <path d="M90 60 L82 40 L102 54 L106 38 L114 60" fill="#334155" stroke="#2D1F14" strokeWidth="5" strokeLinejoin="round" />
        </g>
      )}

      {kind === 'golem' && (
        <g>
          {/* Floating stone fists */}
          <rect x="20" y="96" width="32" height="38" rx="10" fill="#94A3B8" stroke="#2D1F14" strokeWidth="6" />
          <rect x="132" y="92" width="30" height="38" rx="10" fill="#94A3B8" stroke="#2D1F14" strokeWidth="6" />
          {/* Body boulder */}
          <path
            d="M48 64 L78 38 L118 44 L140 76 L136 134 L110 156 L66 154 L44 128 Z"
            fill="#94A3B8"
            stroke="#2D1F14"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path d="M78 38 L92 78 L140 76" fill="none" stroke="#64748B" strokeWidth="5" strokeLinejoin="round" />
          {/* Moss patch */}
          <path d="M52 62 Q78 36 114 44 Q98 62 72 60 Z" fill="#65A30D" stroke="#2D1F14" strokeWidth="5" strokeLinejoin="round" />
          {/* Glowing amber eyes */}
          <rect x="60" y="88" width="22" height="14" rx="5" fill="#FDE047" stroke="#2D1F14" strokeWidth="4" />
          <rect x="98" y="88" width="22" height="14" rx="5" fill="#FDE047" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="67" cy="95" r="3.5" fill="#2D1F14" />
          <circle cx="105" cy="95" r="3.5" fill="#2D1F14" />
          {/* Zigzag mouth */}
          <path d="M64 124 L78 132 L90 124 L102 132 L114 124" fill="none" stroke="#2D1F14" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {kind === 'beetle' && (
        <g>
          {/* Giant horn pointing left */}
          <path
            d="M62 82 C36 68, 22 48, 28 32 C38 42, 52 54, 72 60 Z"
            fill="#F59E0B"
            stroke="#2D1F14"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Small legs */}
          <path d="M64 142 L52 160 M92 146 L86 164 M120 142 L126 160" stroke="#2D1F14" strokeWidth="7" strokeLinecap="round" />
          {/* Glossy purple shell */}
          <ellipse cx="98" cy="106" rx="52" ry="44" fill="#7C3AED" stroke="#2D1F14" strokeWidth="7" />
          <path d="M98 62 C92 98, 92 126, 98 150" stroke="#4C1D95" strokeWidth="6" />
          <ellipse cx="114" cy="84" rx="18" ry="8" fill="#C4B5FD" opacity="0.65" transform="rotate(18 114 84)" />
          {/* Golden mini crown */}
          <polygon points="88,62 96,42 108,54 118,40 126,64" fill="#FBBF24" stroke="#2D1F14" strokeWidth="5" strokeLinejoin="round" />
          {/* Eyes */}
          <circle cx="64" cy="102" r="10" fill="#FEF08A" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="60" cy="102" r="4.5" fill="#2D1F14" />
          <circle cx="84" cy="110" r="8" fill="#FEF08A" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="81" cy="110" r="3.5" fill="#2D1F14" />
        </g>
      )}

      {kind === 'dragon' && (
        <g>
          {/* Bat wing */}
          <path
            d="M114 78 Q154 28 164 68 Q150 76 154 96 Q138 94 126 108 Z"
            fill="#F97316"
            stroke="#2D1F14"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Tail */}
          <path d="M128 128 Q158 134 162 110" fill="none" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" />
          <path d="M128 128 Q158 134 162 110" fill="none" stroke="#2D1F14" strokeWidth="6" strokeLinecap="round" strokeDasharray="0" opacity="0.15" />
          {/* Horns */}
          <polygon points="74,56 64,28 88,48" fill="#FDE047" stroke="#2D1F14" strokeWidth="5" strokeLinejoin="round" />
          <polygon points="104,54 114,26 122,52" fill="#FDE047" stroke="#2D1F14" strokeWidth="5" strokeLinejoin="round" />
          {/* Body */}
          <ellipse cx="94" cy="102" rx="46" ry="50" fill="#EF4444" stroke="#2D1F14" strokeWidth="7" />
          {/* Cream belly */}
          <ellipse cx="82" cy="118" rx="28" ry="26" fill="#FEF3C7" stroke="#2D1F14" strokeWidth="5" />
          <path d="M58 118 Q82 124 106 118 M62 132 Q82 138 102 132" stroke="#D97706" strokeWidth="4" fill="none" strokeLinecap="round" />
          {/* Feet */}
          <ellipse cx="70" cy="152" rx="16" ry="9" fill="#EF4444" stroke="#2D1F14" strokeWidth="6" />
          <ellipse cx="114" cy="152" rx="16" ry="9" fill="#EF4444" stroke="#2D1F14" strokeWidth="6" />
          {/* Snout pointing left */}
          <path d="M56 76 Q26 78 30 98 Q46 106 62 96 Z" fill="#EF4444" stroke="#2D1F14" strokeWidth="6" strokeLinejoin="round" />
          <circle cx="40" cy="86" r="3" fill="#2D1F14" />
          {/* Fierce bright eyes */}
          <circle cx="72" cy="76" r="10" fill="#FEF08A" stroke="#2D1F14" strokeWidth="4" />
          <circle cx="68" cy="76" r="4.5" fill="#2D1F14" />
          <path d="M60 62 L84 68" stroke="#2D1F14" strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
