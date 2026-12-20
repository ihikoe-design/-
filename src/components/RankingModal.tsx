import React, { useState } from 'react';
import { Trash2, Trophy, X } from 'lucide-react';
import { RankingEntry } from '../game/types';
import { BirdSprite } from './BirdSprite';

interface RankingModalProps {
  open: boolean;
  rankings: RankingEntry[];
  highlightId?: string | null;
  onClose: () => void;
  onClear: () => void;
}

const DIFF_LABELS: Record<string, string> = {
  easy: 'やさしい',
  normal: 'ふつう',
  hard: 'むずかしい',
};

export const RankingModal: React.FC<RankingModalProps> = ({
  open,
  rankings,
  highlightId,
  onClose,
  onClear,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1F14]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ranking-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border-[3px] border-[#2D1F14] bg-[#FFFDF7] p-6 shadow-[0_12px_0_rgba(45,31,20,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#2D1F14] bg-[#FBBF24] text-[#2D1F14]">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ranking-title" className="text-2xl font-extrabold text-[#2D1F14]">
                ランキング トップ10
              </h2>
              <p className="text-xs font-bold text-[#78604A]">このパソコンの さいこう きろく</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="とじる"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2D1F14] bg-[#F5EFE2] text-[#2D1F14] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {rankings.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[#D6C7B2] bg-[#FAF5E9] px-6 py-12 text-center">
            <div className="mx-auto mb-3 h-20 w-20">
              <BirdSprite level={1} className="h-full w-full" dropShadow={false} />
            </div>
            <p className="text-lg font-extrabold text-[#2D1F14]">まだ きろく が ないよ！</p>
            <p className="mt-1 text-sm font-bold text-[#78604A]">
              げーむに ちょうせんして、1ばんめの ゆうしゃに なろう！
            </p>
          </div>
        ) : (
          <div className="max-h-[54vh] overflow-y-auto pr-1">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#E6DAC7] text-xs font-extrabold text-[#78604A]">
                  <th className="py-2 pr-2 w-14">じゅんい</th>
                  <th className="py-2 px-2">なまえ</th>
                  <th className="py-2 px-2">とり</th>
                  <th className="py-2 px-2 text-right">せいかい</th>
                  <th className="py-2 pl-2 text-right">スコア</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((entry, index) => {
                  const rank = index + 1;
                  const isNew = highlightId && entry.id === highlightId;
                  return (
                    <tr
                      key={entry.id}
                      className={`border-b border-[#EFE6D7] transition-colors ${
                        isNew ? 'bg-[#FEF3C7]' : index % 2 === 0 ? 'bg-transparent' : 'bg-[#FAF6EE]/60'
                      }`}
                    >
                      <td className="py-2.5 pr-2 font-num text-lg font-bold tabular-nums">
                        <span
                          className={
                            rank === 1
                              ? 'text-[#D97706]'
                              : rank === 2
                              ? 'text-[#64748B]'
                              : rank === 3
                              ? 'text-[#B45309]'
                              : 'text-[#5C4634]'
                          }
                        >
                          {rank}い
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <span className="max-w-[140px] truncate text-base font-extrabold text-[#2D1F14]">
                            {entry.name}
                          </span>
                          {isNew && (
                            <span className="font-num text-xs font-bold text-[#DC2626] whitespace-nowrap">
                              NEW!
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-bold text-[#8B735B]">
                          {DIFF_LABELS[entry.difficulty] || 'ふつう'} · {entry.dateStr}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <BirdSprite
                            level={entry.maxStage}
                            className="h-9 w-9 shrink-0"
                            dropShadow={false}
                          />
                          <span className="text-sm font-bold text-[#4A3525] whitespace-nowrap">
                            {entry.stageLabel}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-num text-base font-bold text-[#059669] tabular-nums whitespace-nowrap">
                        {entry.correctCount}もん
                      </td>
                      <td className="py-2.5 pl-2 text-right font-num text-xl font-bold text-[#2D1F14] tabular-nums whitespace-nowrap">
                        {entry.score.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 border-t-2 border-[#EFE6D7] pt-4">
          {rankings.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#DC2626]">ほんとうに けしますか？</span>
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="rounded-xl border-2 border-[#2D1F14] bg-[#EF4444] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                >
                  はい、けす
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl border-2 border-[#2D1F14] bg-[#F5EFE2] px-3 py-1.5 text-xs font-extrabold text-[#2D1F14] cursor-pointer whitespace-nowrap"
                >
                  やめる
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-[#8B735B] hover:text-[#DC2626] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                きろくを けす
              </button>
            )
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border-2 border-[#2D1F14] bg-[#FBBF24] px-6 py-2.5 text-sm font-extrabold text-[#2D1F14] shadow-[0_3px_0_#2D1F14] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            とじる
          </button>
        </div>
      </div>
    </div>
  );
};
