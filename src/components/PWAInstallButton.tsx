import React, { useState } from 'react';
import { Download, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { sound } from '../game/sound';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    sound.playClick();
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#2D1F14] bg-[#DCFCE7] px-3 text-xs font-extrabold text-[#14532D] transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-[#059669]" aria-hidden="true" />
        <span className="hidden sm:inline">アプリをいれる</span>
        <span className="sm:hidden">ほぞん</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1F14]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border-[3px] border-[#2D1F14] bg-[#FFFDF7] p-6 text-left shadow-[0_12px_0_rgba(45,31,20,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="install-guide-title" className="text-xl font-extrabold text-[#2D1F14]">
                  ワンクリックで あそぶほうほう
                </h2>
                <p className="mt-1 text-xs font-bold text-[#78604A]">
                  いれておくと、ネットがなくても（オフラインでも）あそべます！
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="とじる"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2D1F14] bg-[#F5EFE2] text-[#2D1F14] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {!isIOS ? (
                <>
                  <div className="rounded-2xl border-2 border-[#E6DAC7] bg-[#FAF5E9] p-4">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#2D1F14]">
                      <Monitor className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                      パソコン（Chrome / Edge）の ばあい
                    </div>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs font-bold text-[#4A3525] leading-relaxed">
                      <li>画面の みぎうえの「あたらしいタブで ひらく（共有URL）」から このゲームを ひらきます。</li>
                      <li>アドレスバーの みぎがわに でる <strong>「インストール」アイコン</strong>（画面と↓のマーク）を クリックします。</li>
                      <li>「インストール」を おすと、デスクトップや ホーム画面から ワンクリックで あそべます！</li>
                    </ol>
                  </div>

                  <div className="rounded-2xl border-2 border-[#E6DAC7] bg-[#FAF5E9] p-4">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#2D1F14]">
                      <Smartphone className="h-4 w-4 text-[#0284C7]" aria-hidden="true" />
                      iPad / iPhone（Safari）の ばあい
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#4A3525] leading-relaxed">
                      「共有（□と↑）」ボタン → <strong>「ホーム画面に追加」</strong>を タップしてください。
                    </p>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border-2 border-[#E6DAC7] bg-[#FAF5E9] p-4">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-[#2D1F14]">
                    <Smartphone className="h-4 w-4 text-[#0284C7]" aria-hidden="true" />
                    iPhone / iPad（Safari）での いれかた
                  </div>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs font-bold text-[#4A3525] leading-relaxed">
                    <li>Safariの <strong>共有ボタン（□と↑）</strong>を タップします。</li>
                    <li>したへ スクロールして <strong>「ホーム画面に追加」</strong>を タップします。</li>
                    <li>みぎうえの <strong>「追加」</strong>を おすと、アイコンから ワンクリックで あそべます！</li>
                  </ol>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-2xl border-2 border-[#2D1F14] bg-[#FDE047] py-2.5 text-sm font-extrabold text-[#2D1F14] shadow-[0_3px_0_#2D1F14] cursor-pointer"
            >
              わかった！
            </button>
          </div>
        </div>
      )}
    </>
  );
};
