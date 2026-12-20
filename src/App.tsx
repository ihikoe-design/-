import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  Home,
} from 'lucide-react';
import {
  ARENA_BG_URL,
  BIRD_STAGES,
  DIFFICULTIES,
  DifficultyConfig,
  DifficultyId,
  ENEMIES,
  EnemyInfo,
  GamePhase,
  MathQuestion,
  QUESTIONS_PER_EVOLUTION,
  RankingEntry,
  getBirdStageInfo,
  getLevelDisplayLabel,
} from './game/types';
import { generateQuestion } from './game/mathGenerator';
import { sound } from './game/sound';
import {
  clearRankings,
  loadDifficulty,
  loadMuted,
  loadPlayerName,
  loadRankings,
  renameRankingEntry,
  saveDifficulty,
  saveMuted,
  savePlayerName,
  saveRankingEntry,
} from './game/storage';
import { BirdSprite } from './components/BirdSprite';
import { EnemySprite } from './components/EnemySprite';
import { RankingModal } from './components/RankingModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

interface FloatPopup {
  id: number;
  text: string;
  subtext?: string;
  colorClass: string;
}

interface BurstParticle {
  id: number;
  dx: string;
  dy: string;
  rot: string;
  color: string;
  size: number;
}

function pickEnemyForLevel(level: number, lastKind?: string): EnemyInfo {
  const pool = ENEMIES.filter((e) => e.tier <= Math.min(5, level + 1) && e.kind !== lastKind);
  const candidates = pool.length > 0 ? pool : ENEMIES;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function getQuestionDuration(level: number, diff: DifficultyConfig): number {
  const stage = getBirdStageInfo(level);
  // Gently tighten time only after Phoenix Lv.5+
  const extraLevelPenalty = Math.max(0, level - 5) * 1;
  return Math.max(10, stage.baseTimeSeconds + diff.timerBonus - extraLevelPenalty);
}

function formatDateJa(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [paused, setPaused] = useState(false);
  const [difficultyId, setDifficultyId] = useState<DifficultyId>(() => loadDifficulty());
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());
  const [muted, setMuted] = useState<boolean>(() => {
    const m = loadMuted();
    sound.setMuted(m);
    return m;
  });

  // Ranking modal state
  const [rankings, setRankings] = useState<RankingEntry[]>(() => loadRankings());
  const [rankingOpen, setRankingOpen] = useState(false);
  const [lastRunId, setLastRunId] = useState<string | null>(null);
  const [lastRunRank, setLastRunRank] = useState<number>(-1);

  // Active gameplay state
  const [level, setLevel] = useState(1);
  const [prevLevelForEvolve, setPrevLevelForEvolve] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hp, setHp] = useState(100);
  const [maxHp, setMaxHp] = useState(100);

  const [question, setQuestion] = useState<MathQuestion>(() => generateQuestion(1));
  const [enemy, setEnemy] = useState<EnemyInfo>(() => ENEMIES[0]);
  const [enemyKey, setEnemyKey] = useState(1);
  const [wrongChoices, setWrongChoices] = useState<number[]>([]);
  const [hoveredChoice, setHoveredChoice] = useState<number | null>(null);
  const [selectedCorrect, setSelectedCorrect] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  // Timer & drain state
  const [timeLeft, setTimeLeft] = useState(18);
  const [timeTotal, setTimeTotal] = useState(18);
  const isTimeUp = phase === 'PLAYING' && !paused && timeLeft <= 0 && selectedCorrect === null;

  // Animation states
  const [birdAnim, setBirdAnim] = useState<'idle' | 'attack' | 'hurt'>('idle');
  const [enemyAnim, setEnemyAnim] = useState<'enter' | 'idle' | 'attack' | 'defeat'>('enter');
  const [cardShake, setCardShake] = useState(false);
  const [showProjectile, setShowProjectile] = useState(false);
  const [popups, setPopups] = useState<FloatPopup[]>([]);
  const [bursts, setBursts] = useState<BurstParticle[]>([]);
  const [arenaError, setArenaError] = useState(false);

  // Mutable refs for accurate loop & avoiding double triggers
  const lockedRef = useRef(false);
  const lastDrainTickRef = useRef(0);
  const lastWarnSecRef = useRef<number | null>(null);
  const popupSeqRef = useRef(1);
  const lastEnemyKindRef = useRef<string>('slime');
  const lastQuestionSigRef = useRef<string>('');
  const pendingNextTimeoutRef = useRef<number | null>(null);
  const evolveAutoTimerRef = useRef<number | null>(null);
  const gameEndedRef = useRef(false);
  const timeLeftRef = useRef(18);
  const hpRef = useRef(100);
  const scoreRef = useRef(0);
  const correctCountRef = useRef(0);
  const levelRef = useRef(1);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);
  useEffect(() => {
    hpRef.current = hp;
  }, [hp]);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    correctCountRef.current = correctCount;
  }, [correctCount]);
  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  const diffConfig = useMemo(
    () => DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[1],
    [difficultyId]
  );

  const currentStage = getBirdStageInfo(level);
  const currentLevelLabel = getLevelDisplayLabel(level);
  const progressInLevel = correctCount % QUESTIONS_PER_EVOLUTION;
  const remainingToEvolve = QUESTIONS_PER_EVOLUTION - progressInLevel;

  const clearScheduledTimers = useCallback(() => {
    if (pendingNextTimeoutRef.current !== null) {
      window.clearTimeout(pendingNextTimeoutRef.current);
      pendingNextTimeoutRef.current = null;
    }
    if (evolveAutoTimerRef.current !== null) {
      window.clearTimeout(evolveAutoTimerRef.current);
      evolveAutoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
    };
  }, [clearScheduledTimers]);

  const spawnPopup = useCallback((text: string, colorClass: string, subtext?: string) => {
    const id = popupSeqRef.current++;
    setPopups((prev) => [...prev.slice(-4), { id, text, subtext, colorClass }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 920);
  }, []);

  const spawnBurst = useCallback((color: string) => {
    const base = popupSeqRef.current++;
    const colors = [color, '#FDE047', '#FFFFFF', '#FB923C'];
    const particles: BurstParticle[] = Array.from({ length: 10 }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / 10 + (Math.random() - 0.5) * 0.35;
      const dist = 58 + Math.random() * 58;
      return {
        id: base * 100 + idx,
        dx: `${Math.round(Math.cos(angle) * dist)}px`,
        dy: `${Math.round(Math.sin(angle) * dist)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 240)}deg`,
        color: colors[idx % colors.length],
        size: 10 + Math.round(Math.random() * 10),
      };
    });
    setBursts(particles);
    window.setTimeout(() => {
      setBursts([]);
    }, 660);
  }, []);

  const loadNextEncounter = useCallback(
    (targetLevel: number) => {
      const nextQ = generateQuestion(targetLevel, lastQuestionSigRef.current);
      lastQuestionSigRef.current = nextQ.tokens
        .map((t) => (t.type === 'num' ? t.value : t.type === 'op' ? t.value : t.type))
        .join('');
      const nextEnemy = pickEnemyForLevel(targetLevel, lastEnemyKindRef.current);
      lastEnemyKindRef.current = nextEnemy.kind;

      const dur = getQuestionDuration(targetLevel, diffConfig);
      setQuestion(nextQ);
      setEnemy(nextEnemy);
      setEnemyKey((k) => k + 1);
      setWrongChoices([]);
      setHoveredChoice(null);
      setSelectedCorrect(null);
      setShowHint(false);
      timeLeftRef.current = dur;
      setTimeLeft(dur);
      setTimeTotal(dur);
      setBirdAnim('idle');
      setEnemyAnim('enter');
      setShowProjectile(false);
      lastWarnSecRef.current = null;
      lastDrainTickRef.current = 0;
      lockedRef.current = false;

      window.setTimeout(() => {
        setEnemyAnim((cur) => (cur === 'enter' ? 'idle' : cur));
      }, 390);
    },
    [diffConfig]
  );

  const finishGame = useCallback(
    (finalScore: number, finalCorrect: number, finalLevel: number) => {
      if (gameEndedRef.current) return;
      gameEndedRef.current = true;
      lockedRef.current = true;
      clearScheduledTimers();
      sound.playGameOver();

      const cleanName = playerName.trim() || 'ゆうしゃ';
      savePlayerName(cleanName);

      const entry: RankingEntry = {
        id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: cleanName,
        score: finalScore,
        correctCount: finalCorrect,
        maxStage: Math.min(BIRD_STAGES.length, finalLevel),
        stageLabel: getLevelDisplayLabel(finalLevel),
        difficulty: difficultyId,
        dateStr: formatDateJa(new Date()),
      };

      const { rankings: updated, rank } = saveRankingEntry(entry);
      setRankings(updated);
      setLastRunId(entry.id);
      setLastRunRank(rank);
      setPaused(false);
      setPhase('GAME_OVER');
    },
    [clearScheduledTimers, difficultyId, playerName]
  );

  const startGame = useCallback(() => {
    sound.playClick();
    clearScheduledTimers();
    gameEndedRef.current = false;
    saveDifficulty(difficultyId);
    if (playerName.trim()) savePlayerName(playerName);

    const startLv = diffConfig.startLevel;
    const initialMaxHp = 100 + getBirdStageInfo(startLv).maxHpBonus;
    levelRef.current = startLv;
    correctCountRef.current = 0;
    scoreRef.current = 0;
    hpRef.current = initialMaxHp;
    setLevel(startLv);
    setCorrectCount(0);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setHp(initialMaxHp);
    setMaxHp(initialMaxHp);
    setPaused(false);
    setPopups([]);
    setBursts([]);
    setLastRunId(null);
    setLastRunRank(-1);
    setPhase('PLAYING');
    loadNextEncounter(startLv);
  }, [clearScheduledTimers, diffConfig.startLevel, difficultyId, loadNextEncounter, playerName]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      saveMuted(next);
      if (!next) sound.playClick();
      return next;
    });
  }, []);

  const handleReturnTitle = useCallback(() => {
    sound.playClick();
    clearScheduledTimers();
    setPaused(false);
    setPhase('TITLE_MENU');
  }, [clearScheduledTimers]);

  const handleContinueFromEvolution = useCallback(() => {
    if (phase !== 'EVOLVING') return;
    sound.playClick();
    if (evolveAutoTimerRef.current !== null) {
      window.clearTimeout(evolveAutoTimerRef.current);
      evolveAutoTimerRef.current = null;
    }
    setPhase('PLAYING');
    loadNextEncounter(level);
  }, [level, loadNextEncounter, phase]);

  // Smooth countdown + continuous HP drain after time expires (no per-frame teardown)
  useEffect(() => {
    if (phase !== 'PLAYING' || paused || selectedCorrect !== null || rankingOpen) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (gameEndedRef.current) return;
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (timeLeftRef.current > 0) {
        const next = Math.max(0, timeLeftRef.current - dt);
        timeLeftRef.current = next;
        setTimeLeft(next);

        const ceilSec = Math.ceil(next);
        if (ceilSec <= 4 && ceilSec >= 1 && lastWarnSecRef.current !== ceilSec) {
          lastWarnSecRef.current = ceilSec;
          sound.playTick(ceilSec <= 2);
        }
        if (next === 0) {
          lastDrainTickRef.current = now;
          setEnemyAnim('attack');
          setBirdAnim('hurt');
          sound.playDrainHit();
          window.setTimeout(() => {
            setEnemyAnim((cur) => (cur === 'attack' ? 'idle' : cur));
            setBirdAnim((cur) => (cur === 'hurt' ? 'idle' : cur));
          }, 420);
        }
      } else {
        // Drain HP continuously once timer reaches 0
        if (now - lastDrainTickRef.current > 1100) {
          lastDrainTickRef.current = now;
          setEnemyAnim('attack');
          setBirdAnim('hurt');
          sound.playDrainHit();
          window.setTimeout(() => {
            setEnemyAnim((cur) => (cur === 'attack' ? 'idle' : cur));
            setBirdAnim((cur) => (cur === 'hurt' ? 'idle' : cur));
          }, 420);
        }
        const nextHp = Math.max(0, hpRef.current - diffConfig.drainPerSecond * dt);
        hpRef.current = nextHp;
        setHp(nextHp);
        if (nextHp <= 0) {
          finishGame(scoreRef.current, correctCountRef.current, levelRef.current);
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, paused, selectedCorrect, rankingOpen, diffConfig.drainPerSecond, finishGame]);

  const handleSelectChoice = useCallback(
    (choice: number) => {
      if (phase !== 'PLAYING' || paused || rankingOpen || lockedRef.current) return;
      if (wrongChoices.includes(choice) || selectedCorrect !== null) return;

      if (choice === question.answer) {
        // Correct answer!
        lockedRef.current = true;
        setSelectedCorrect(choice);
        setHoveredChoice(null);

        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const nextCorrect = correctCount + 1;

        // Calculate score with speed bonus + combo bonus + level & difficulty multipliers
        const basePts = 100 + (level - 1) * 35;
        const speedBonus = timeLeft > 0 ? Math.round((timeLeft / timeTotal) * 60) : 0;
        const comboBonus = Math.min(80, (nextCombo - 1) * 15);
        const earned = Math.round((basePts + speedBonus + comboBonus) * diffConfig.scoreMultiplier);
        const nextScore = score + earned;

        sound.playCorrect(nextCombo);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setCorrectCount(nextCorrect);
        setScore(nextScore);

        // Trigger battle attack sequence
        setBirdAnim('attack');
        setShowProjectile(true);
        setEnemyAnim('defeat');
        spawnBurst(currentStage.projectileColor);
        spawnPopup(
          `+${earned}`,
          'text-[#F59E0B]',
          speedBonus >= 30 ? 'スピードボーナス！' : nextCombo >= 3 ? `${nextCombo}れんぞく！` : undefined
        );

        // Check evolution every 10 correct answers
        const willEvolve = nextCorrect > 0 && nextCorrect % QUESTIONS_PER_EVOLUTION === 0;

        pendingNextTimeoutRef.current = window.setTimeout(() => {
          setShowProjectile(false);
          if (willEvolve) {
            const nextLv = level + 1;
            const nextStageInfo = getBirdStageInfo(nextLv);
            const nextMaxHp = 100 + nextStageInfo.maxHpBonus;
            setPrevLevelForEvolve(level);
            setLevel(nextLv);
            setMaxHp(nextMaxHp);
            setHp((prev) => Math.min(nextMaxHp, prev + 30));
            sound.playEvolution();
            setPhase('EVOLVING');
            lockedRef.current = false;

            evolveAutoTimerRef.current = window.setTimeout(() => {
              setPhase('PLAYING');
              loadNextEncounter(nextLv);
            }, 3400);
          } else {
            loadNextEncounter(level);
          }
        }, 680);
      } else {
        // Wrong answer! Let player try again with gentle penalty & hint
        sound.playWrong();
        setWrongChoices((prev) => [...prev, choice]);
        setCombo(0);
        setShowHint(true);
        setCardShake(true);
        setBirdAnim('hurt');
        setEnemyAnim('attack');
        spawnPopup(`−${diffConfig.wrongDamage} HP`, 'text-[#E11D48]', 'ざんねん…もういちど！');

        window.setTimeout(() => {
          setCardShake(false);
          setBirdAnim((cur) => (cur === 'hurt' ? 'idle' : cur));
          setEnemyAnim((cur) => (cur === 'attack' ? 'idle' : cur));
        }, 420);

        setHp((prevHp) => {
          const nextHp = Math.max(0, prevHp - diffConfig.wrongDamage);
          if (nextHp <= 0) {
            window.setTimeout(() => {
              finishGame(score, correctCount, level);
            }, 220);
          }
          return nextHp;
        });
      }
    },
    [
      phase,
      paused,
      rankingOpen,
      wrongChoices,
      selectedCorrect,
      question.answer,
      combo,
      maxCombo,
      correctCount,
      level,
      timeLeft,
      timeTotal,
      diffConfig.scoreMultiplier,
      diffConfig.wrongDamage,
      score,
      currentStage.projectileColor,
      spawnBurst,
      spawnPopup,
      loadNextEncounter,
      finishGame,
    ]
  );

  // Keyboard shortcuts for PC play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rankingOpen) {
        if (e.key === 'Escape') setRankingOpen(false);
        return;
      }

      if (phase === 'TITLE_MENU') {
        if (e.key === 'Enter' && document.activeElement?.tagName !== 'INPUT') {
          startGame();
        }
        return;
      }

      if (phase === 'EVOLVING') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleContinueFromEvolution();
        }
        return;
      }

      if (phase === 'GAME_OVER') {
        if (e.key === 'Enter' && document.activeElement?.tagName !== 'INPUT') {
          startGame();
        }
        return;
      }

      if (phase === 'PLAYING') {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          setPaused((p) => !p);
          sound.playClick();
          return;
        }
        if (paused) return;
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && question.choices[idx] !== undefined) {
          handleSelectChoice(question.choices[idx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    paused,
    rankingOpen,
    question.choices,
    handleSelectChoice,
    startGame,
    handleContinueFromEvolution,
  ]);

  const handleRenameLastRun = (newName: string) => {
    setPlayerName(newName);
    savePlayerName(newName);
    if (!lastRunId) return;
    setRankings(renameRankingEntry(lastRunId, newName));
  };

  const handleClearRankings = () => {
    clearRankings();
    setRankings([]);
    setLastRunId(null);
    setLastRunRank(-1);
    sound.playClick();
  };

  const hpPercent = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const timerPercent = timeTotal > 0 ? Math.max(0, Math.min(100, (timeLeft / timeTotal) * 100)) : 0;
  const displayedBlankValue = selectedCorrect !== null ? selectedCorrect : hoveredChoice;

  // Shared sunny meadow background
  const renderBackdrop = (subtleOverlay = false) => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#7DD3FC] via-[#CBEAFE] to-[#9BE15D]">
      {!arenaError && (
        <img
          src={ARENA_BG_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setArenaError(true)}
          className="h-full w-full object-cover object-bottom"
        />
      )}
      {subtleOverlay && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#EAF6FF]/55 via-[#EAF6FF]/20 to-[#2D1F14]/25" />
      )}
    </div>
  );

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#DCEEFB] text-[#2D1F14] select-none">
      {/* Compact single-row top header */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b-[3px] border-[#2D1F14] bg-[#FFFDF7] px-4 sm:px-6">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => {
            if (phase === 'PLAYING') {
              setPaused(true);
            } else {
              handleReturnTitle();
            }
          }}
          className="text-lg sm:text-xl font-extrabold tracking-tight text-[#2D1F14] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#D97706] transition-colors"
        >
          とりさんすうバトル
        </button>

        {/* Zone 2: Live HUD metrics when playing */}
        {phase === 'PLAYING' ? (
          <div className="flex items-center gap-4 sm:gap-7 min-w-0">
            {/* HP bar with explicit numeric count */}
            <div className="flex items-center gap-2 shrink-0">
              <Heart
                className={`h-5 w-5 shrink-0 ${
                  hpPercent <= 30 ? 'fill-[#E11D48] text-[#E11D48]' : 'fill-[#F43F5E] text-[#2D1F14]'
                }`}
                aria-hidden="true"
              />
              <div className="w-28 sm:w-36 h-4 overflow-hidden rounded-full border-2 border-[#2D1F14] bg-[#EFE6D7]">
                <div
                  className={`h-full transition-all duration-150 ${
                    hpPercent <= 30 ? 'bg-[#E11D48]' : hpPercent <= 60 ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
                  }`}
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
              <span
                className={`font-num text-sm font-bold tabular-nums whitespace-nowrap ${
                  hpPercent <= 30 ? 'text-[#E11D48]' : 'text-[#2D1F14]'
                }`}
              >
                {Math.ceil(hp)}/{maxHp}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-2 text-sm font-bold text-[#78604A] whitespace-nowrap shrink-0">
              <span>スコア</span>
              <span className="font-num text-lg font-bold text-[#2D1F14] tabular-nums">
                {score.toLocaleString()}
              </span>
              <span aria-hidden="true" className="text-[#C7B7A0]">
                ·
              </span>
              <span>せいかい</span>
              <span className="font-num text-lg font-bold text-[#059669] tabular-nums">
                {correctCount}
              </span>
              {combo >= 2 && (
                <>
                  <span aria-hidden="true" className="text-[#C7B7A0]">
                    ·
                  </span>
                  <span className="font-num text-base font-bold text-[#D97706] tabular-nums">
                    {combo}コンボ
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-[#78604A] whitespace-nowrap">
            <span>7さいからの □の けいさんバトル</span>
            <span aria-hidden="true">·</span>
            <span>キーボード 1〜4 たいおう</span>
          </div>
        )}

        {/* Zone 3: Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={() => {
                setPaused((p) => !p);
                sound.playClick();
              }}
              aria-label={paused ? 'つづける' : 'ポーズ'}
              className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#2D1F14] bg-[#F5EFE2] px-3 text-xs font-extrabold text-[#2D1F14] transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span className="hidden sm:inline">{paused ? 'つづける' : 'ポーズ'}</span>
            </button>
          )}
          {phase !== 'PLAYING' && <PWAInstallButton />}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setRankingOpen(true);
            }}
            className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#2D1F14] bg-[#FEF3C7] px-3 text-xs font-extrabold text-[#2D1F14] transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trophy className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            <span>ランキング</span>
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'おとを ON にする' : 'おとを OFF にする'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2D1F14] bg-[#F5EFE2] text-[#2D1F14] transition-transform hover:-translate-y-0.5 cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        {/* ======================== TITLE MENU ======================== */}
        {phase === 'TITLE_MENU' && (
          <div className="relative flex h-full w-full items-center justify-center p-4 sm:p-6">
            {renderBackdrop(true)}

            <div className="relative z-10 grid w-full max-w-6xl grid-cols-1 items-center gap-6 lg:grid-cols-12">
              {/* Left showcase: Title + Bird Evolution Path */}
              <div className="flex flex-col items-center lg:items-start lg:col-span-7 text-center lg:text-left">
                <h1 className="text-stroke-brown text-4xl sm:text-6xl font-extrabold tracking-tight text-[#FDE047] leading-[1.12] [text-wrap:balance]">
                  とりさんすうバトル
                </h1>
                <p className="text-stroke-cream mt-3 max-w-xl text-base sm:text-lg font-extrabold text-[#2D1F14]">
                  □に はいる かずを えらんで てきを たおそう！
                  <br className="hidden sm:block" />
                  10もん せいかいするたびに、つよい とりに しんかするよ！
                </p>

                {/* Evolution showcase row */}
                <div className="mt-6 flex w-full max-w-xl items-center justify-between gap-1 sm:gap-2 rounded-3xl border-[3px] border-[#2D1F14] bg-[#FFFDF7]/95 px-3 py-3 sm:px-5 sm:py-4 shadow-[0_8px_0_rgba(45,31,20,0.2)]">
                  {BIRD_STAGES.map((stage, idx) => (
                    <React.Fragment key={stage.stage}>
                      <div className="flex flex-col items-center min-w-0 flex-1">
                        <div className="h-14 w-14 sm:h-20 sm:w-20 flex items-center justify-center">
                          <BirdSprite
                            level={stage.stage}
                            className={`h-full w-full ${idx === 0 ? 'anim-bird-idle' : ''}`}
                            dropShadow={false}
                          />
                        </div>
                        <span className="mt-1 text-[11px] sm:text-xs font-extrabold text-[#2D1F14] whitespace-nowrap">
                          {stage.name}
                        </span>
                      </div>
                      {idx < BIRD_STAGES.length - 1 && (
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#B49A7D]"
                          aria-hidden="true"
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Example equations */}
                <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-sm font-extrabold text-[#2D1F14]">
                  <span className="text-stroke-cream">れいだい：</span>
                  <span className="font-num rounded-xl border-2 border-[#2D1F14] bg-[#FFFDF7]/95 px-3 py-1 shadow-[0_2px_0_#2D1F14]">
                    □ + 12 = 17
                  </span>
                  <span className="font-num rounded-xl border-2 border-[#2D1F14] bg-[#FFFDF7]/95 px-3 py-1 shadow-[0_2px_0_#2D1F14]">
                    12 − □ + 20 = 25
                  </span>
                </div>
              </div>

              {/* Right setup card */}
              <div className="lg:col-span-5 mx-auto w-full max-w-md rounded-3xl border-[3px] border-[#2D1F14] bg-[#FFFDF7] p-6 shadow-[0_10px_0_rgba(45,31,20,0.24)]">
                <div>
                  <label
                    htmlFor="player-name-input"
                    className="block text-sm font-extrabold text-[#2D1F14] mb-1.5"
                  >
                    きみの なまえ
                  </label>
                  <input
                    id="player-name-input"
                    type="text"
                    maxLength={12}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="れい：たろう"
                    className="w-full rounded-2xl border-2 border-[#2D1F14] bg-[#FAF5E9] px-4 py-2.5 text-lg font-extrabold text-[#2D1F14] placeholder:text-[#A6927A] focus:outline-none focus:ring-4 focus:ring-[#FBBF24]/50"
                  />
                </div>

                <div className="mt-5">
                  <div className="text-sm font-extrabold text-[#2D1F14] mb-2">むずかしさ</div>
                  <div className="grid grid-cols-3 gap-2">
                    {DIFFICULTIES.map((diff) => {
                      const active = difficultyId === diff.id;
                      return (
                        <button
                          key={diff.id}
                          type="button"
                          onClick={() => {
                            setDifficultyId(diff.id);
                            saveDifficulty(diff.id);
                            sound.playClick();
                          }}
                          className={`rounded-2xl border-2 px-2 py-2.5 text-sm font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#2D1F14] bg-[#FDE047] text-[#2D1F14] shadow-[0_3px_0_#2D1F14] -translate-y-0.5'
                              : 'border-[#D6C7B2] bg-[#FAF5E9] text-[#6B5440] hover:border-[#2D1F14]'
                          }`}
                        >
                          {diff.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#78604A]">{diffConfig.sublabel}</p>
                </div>

                <button
                  type="button"
                  onClick={startGame}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-[#2D1F14] bg-[#10B981] px-6 py-4 text-xl font-extrabold text-white shadow-[0_5px_0_#2D1F14] transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#2D1F14] cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-6 w-6 fill-white" aria-hidden="true" />
                  ゲームスタート！
                </button>

                {rankings.length > 0 && (
                  <div className="mt-4 flex items-center justify-between border-t-2 border-[#EFE6D7] pt-3 text-xs font-bold text-[#78604A]">
                    <span>さいこうきろく：{rankings[0].name}</span>
                    <span className="font-num text-sm font-bold text-[#D97706] tabular-nums">
                      {rankings[0].score.toLocaleString()}てん
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================== PLAYING ======================== */}
        {phase === 'PLAYING' && (
          <div className="flex h-full w-full flex-col">
            {/* Upper Battle Arena */}
            <div className="relative flex-1 min-h-[240px] w-full overflow-hidden">
              {renderBackdrop(false)}

              {/* Danger red rim when time is up and HP is draining */}
              {isTimeUp && (
                <div className="pointer-events-none absolute inset-0 z-10 border-[8px] border-[#E11D48]/70 shadow-[inset_0_0_50px_rgba(225,29,72,0.38)]" />
              )}

              {/* Time-up warning banner */}
              {isTimeUp && (
                <div className="anim-danger-flash absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-2xl border-[3px] border-[#2D1F14] bg-[#E11D48] px-5 py-1.5 text-sm sm:text-base font-extrabold text-white shadow-[0_4px_0_#2D1F14] whitespace-nowrap">
                  じかんぎれ！ HPが へっているよ！ はやく こたえよう！
                </div>
              )}

              {/* Evolution progress strip pinned gently at top-left of arena */}
              <div className="absolute top-3 left-4 z-20 flex flex-col gap-1 rounded-2xl border-2 border-[#2D1F14] bg-[#FFFDF7]/92 px-3.5 py-2 shadow-[0_3px_0_rgba(45,31,20,0.2)]">
                <div className="flex items-baseline gap-2 text-xs font-extrabold text-[#2D1F14] whitespace-nowrap">
                  <span>Lv.{level} {currentLevelLabel}</span>
                  <span aria-hidden="true" className="text-[#C7B7A0]">·</span>
                  <span className="text-[#D97706]">あと {remainingToEvolve}もん で しんか</span>
                </div>
                <div className="flex items-center gap-1" aria-label={`しんかまで ${progressInLevel} / ${QUESTIONS_PER_EVOLUTION}`}>
                  {Array.from({ length: QUESTIONS_PER_EVOLUTION }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-4 rounded-sm border border-[#2D1F14] transition-colors ${
                        idx < progressInLevel ? 'bg-[#F59E0B]' : 'bg-[#EFE6D7]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Enemy name label pinned at top-right of arena */}
              <div className="absolute top-3 right-4 z-20 rounded-2xl border-2 border-[#2D1F14] bg-[#FFFDF7]/92 px-3.5 py-2 text-right shadow-[0_3px_0_rgba(45,31,20,0.2)]">
                <div className="text-sm font-extrabold text-[#2D1F14] whitespace-nowrap">{enemy.name}</div>
                <div className="text-[11px] font-bold text-[#78604A] whitespace-nowrap">
                  {question.patternLabel}
                </div>
              </div>

              {/* Battlefield Stage Fighters */}
              <div className="relative z-10 mx-auto flex h-full max-w-5xl items-end justify-between px-6 sm:px-16 pb-5 sm:pb-8">
                {/* Player Bird */}
                <div className="relative flex flex-col items-center">
                  <div
                    className={`relative h-36 w-36 sm:h-48 sm:w-48 lg:h-56 lg:w-56 ${
                      birdAnim === 'attack'
                        ? 'anim-bird-attack z-30'
                        : birdAnim === 'hurt'
                        ? 'anim-bird-hurt'
                        : currentStage.flying
                        ? 'anim-bird-hover -translate-y-4'
                        : 'anim-bird-idle'
                    }`}
                  >
                    <BirdSprite level={level} className="h-full w-full" />
                  </div>
                  {/* Ground shadow */}
                  <div className="h-3.5 w-28 sm:w-36 -mt-2 rounded-full bg-[#2D1F14]/20 blur-[1px]" />
                </div>

                {/* Attack projectile */}
                {showProjectile && (
                  <div className="pointer-events-none absolute left-[24%] bottom-[38%] z-30 anim-projectile">
                    <div
                      className="h-9 w-9 rounded-full border-[3px] border-[#2D1F14] shadow-[0_0_24px_rgba(251,191,36,0.9)]"
                      style={{ backgroundColor: currentStage.projectileColor }}
                    />
                  </div>
                )}

                {/* Enemy Monster */}
                <div className="relative flex flex-col items-center">
                  {/* Hit burst particles */}
                  {bursts.length > 0 && (
                    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                      {bursts.map((p) => (
                        <span
                          key={p.id}
                          className="anim-burst-star absolute rounded-full border-2 border-[#2D1F14]"
                          style={
                            {
                              width: p.size,
                              height: p.size,
                              backgroundColor: p.color,
                              '--dx': p.dx,
                              '--dy': p.dy,
                              '--rot': p.rot,
                            } as React.CSSProperties
                          }
                        />
                      ))}
                    </div>
                  )}

                  {/* Floating score / damage popups */}
                  {popups.map((popup) => (
                    <div
                      key={popup.id}
                      className="pointer-events-none anim-float-up absolute left-1/2 -top-4 z-40 flex flex-col items-center whitespace-nowrap"
                    >
                      <span
                        className={`font-num text-stroke-cream text-3xl sm:text-4xl font-bold ${popup.colorClass}`}
                      >
                        {popup.text}
                      </span>
                      {popup.subtext && (
                        <span className="text-stroke-cream text-xs sm:text-sm font-extrabold text-[#2D1F14]">
                          {popup.subtext}
                        </span>
                      )}
                    </div>
                  ))}

                  <div
                    key={enemyKey}
                    className={`h-32 w-32 sm:h-44 sm:w-44 lg:h-48 lg:w-48 ${
                      enemyAnim === 'defeat'
                        ? 'anim-enemy-defeat'
                        : enemyAnim === 'attack'
                        ? 'anim-enemy-attack'
                        : enemyAnim === 'enter'
                        ? 'anim-enemy-enter'
                        : 'anim-enemy-idle'
                    }`}
                  >
                    <EnemySprite kind={enemy.kind} name={enemy.name} className="h-full w-full" />
                  </div>
                  <div className="h-3.5 w-28 sm:w-32 -mt-2 rounded-full bg-[#2D1F14]/20 blur-[1px]" />
                </div>
              </div>
            </div>

            {/* Lower Equation & Answer Deck */}
            <section
              aria-label="けいさん もんだい"
              className={`relative z-20 shrink-0 border-t-[4px] border-[#2D1F14] bg-[#FFFDF7] px-4 pt-3 pb-4 sm:px-8 sm:pt-4 sm:pb-6 shadow-[0_-8px_24px_rgba(45,31,20,0.12)] ${
                cardShake ? 'anim-shake-panel' : ''
              }`}
            >
              <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 sm:gap-4">
                {/* Timer bar row */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-sm font-extrabold whitespace-nowrap shrink-0">
                    <Timer
                      className={`h-4 w-4 ${isTimeUp || timeLeft <= 4 ? 'text-[#E11D48]' : 'text-[#78604A]'}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`font-num tabular-nums w-[82px] ${
                        isTimeUp || timeLeft <= 4 ? 'text-[#E11D48]' : 'text-[#2D1F14]'
                      }`}
                    >
                      {isTimeUp ? 'じかんぎれ' : `あと ${Math.ceil(timeLeft)}びょう`}
                    </span>
                  </div>
                  <div className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-[#2D1F14] bg-[#EFE6D7]">
                    <div
                      className={`h-full transition-all duration-100 ${
                        isTimeUp || timeLeft <= 4
                          ? 'bg-[#E11D48]'
                          : timeLeft <= 8
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#0EA5E9]'
                      }`}
                      style={{ width: `${timerPercent}%` }}
                    />
                  </div>
                  <div className="hidden sm:block text-xs font-bold text-[#8B735B] whitespace-nowrap shrink-0">
                    せいかいの かずを クリック（1〜4キー）
                  </div>
                </div>

                {/* Big Equation Display */}
                <div className="flex min-h-[76px] sm:min-h-[92px] flex-wrap items-center justify-center gap-2 sm:gap-4 rounded-3xl border-[3px] border-[#2D1F14] bg-[#FAF4E6] px-4 py-3 sm:py-4">
                  {question.tokens.map((token, idx) => {
                    if (token.type === 'num') {
                      return (
                        <span
                          key={idx}
                          className="font-num text-4xl sm:text-5xl lg:text-6xl font-bold text-[#2D1F14] tabular-nums leading-none"
                        >
                          {token.value}
                        </span>
                      );
                    }
                    if (token.type === 'op') {
                      return (
                        <span
                          key={idx}
                          className="font-num text-3xl sm:text-5xl font-bold text-[#78604A] leading-none"
                        >
                          {token.value}
                        </span>
                      );
                    }
                    if (token.type === 'eq') {
                      return (
                        <span
                          key={idx}
                          className="font-num text-3xl sm:text-5xl font-bold text-[#78604A] leading-none"
                        >
                          =
                        </span>
                      );
                    }
                    // The □ fill-in-the-blank box
                    const isFilledCorrect = selectedCorrect !== null;
                    return (
                      <span
                        key={idx}
                        className={`font-num inline-flex h-14 min-w-[74px] sm:h-[70px] sm:min-w-[92px] items-center justify-center rounded-2xl border-[3px] px-3 text-4xl sm:text-5xl font-bold leading-none transition-all ${
                          isFilledCorrect
                            ? 'border-[#065F46] bg-[#10B981] text-white shadow-[0_3px_0_#065F46]'
                            : displayedBlankValue !== null
                            ? 'border-[#2D1F14] bg-[#FDE047] text-[#2D1F14] shadow-[0_3px_0_#2D1F14]'
                            : 'anim-square-pulse border-[#D97706] bg-[#FEF3C7] text-[#D97706] shadow-[inset_0_2px_0_rgba(217,119,6,0.2)]'
                        }`}
                      >
                        {displayedBlankValue !== null ? displayedBlankValue : '？'}
                      </span>
                    );
                  })}
                </div>

                {/* Friendly Hint after a wrong try */}
                {showHint && (
                  <div className="text-center text-sm font-extrabold text-[#B45309]">
                    {question.hint}
                  </div>
                )}

                {/* 4 Large Answer Choices */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {question.choices.map((choice, idx) => {
                    const isWrong = wrongChoices.includes(choice);
                    const isCorrect = selectedCorrect === choice;

                    return (
                      <button
                        key={`${question.id}_${choice}`}
                        type="button"
                        disabled={isWrong || selectedCorrect !== null}
                        onMouseEnter={() => {
                          if (!isWrong && selectedCorrect === null) setHoveredChoice(choice);
                        }}
                        onMouseLeave={() => {
                          setHoveredChoice((cur) => (cur === choice ? null : cur));
                        }}
                        onClick={() => handleSelectChoice(choice)}
                        className={`relative flex h-20 sm:h-24 items-center justify-center rounded-2xl border-[3px] text-4xl sm:text-5xl font-num font-bold tabular-nums transition-all ${
                          isCorrect
                            ? 'border-[#065F46] bg-[#10B981] text-white shadow-[0_3px_0_#065F46] scale-[1.03]'
                            : isWrong
                            ? 'border-[#CBD5E1] bg-[#F1F5F9] text-[#94A3B8] line-through cursor-not-allowed opacity-70'
                            : 'border-[#2D1F14] bg-white text-[#2D1F14] shadow-[0_5px_0_#2D1F14] hover:-translate-y-1 hover:bg-[#FEF9C3] active:translate-y-1 active:shadow-[0_1px_0_#2D1F14] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]'
                        }`}
                      >
                        <span
                          className={`absolute top-2 left-2.5 text-xs font-extrabold ${
                            isCorrect
                              ? 'text-white/90'
                              : isWrong
                              ? 'text-[#94A3B8]'
                              : 'text-[#A6927A]'
                          }`}
                        >
                          {idx + 1}
                        </span>

                        {isCorrect && (
                          <Check className="mr-2 h-8 w-8 shrink-0 stroke-[3.5]" aria-hidden="true" />
                        )}
                        {isWrong && (
                          <X className="mr-1 h-7 w-7 shrink-0 text-[#E11D48] stroke-[3]" aria-hidden="true" />
                        )}

                        <span>{choice}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ======================== EVOLUTION CELEBRATION ======================== */}
        {phase === 'EVOLVING' && (
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#FEF3C7] via-[#FDE68A] to-[#FDBA74] p-6">
            {/* Spinning sunlit rays */}
            <div
              className="pointer-events-none anim-spin-slow absolute h-[140vmax] w-[140vmax] opacity-25"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, #FFFFFF 0deg 15deg, transparent 15deg 30deg)',
              }}
            />

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center rounded-3xl border-[4px] border-[#2D1F14] bg-[#FFFDF7] p-8 text-center shadow-[0_12px_0_rgba(45,31,20,0.25)]">
              <div className="text-sm font-extrabold text-[#D97706]">
                10もん せいかい！ おめでとう！
              </div>
              <h2 className="mt-1 text-3xl sm:text-5xl font-extrabold text-[#2D1F14]">
                しんかしたよ！
              </h2>

              <div className="my-6 flex items-center justify-center gap-4 sm:gap-8">
                <div className="flex flex-col items-center opacity-70">
                  <BirdSprite
                    level={prevLevelForEvolve}
                    className="h-20 w-20 sm:h-24 sm:w-24"
                    dropShadow={false}
                  />
                  <span className="mt-1 text-xs font-extrabold text-[#78604A]">
                    {getLevelDisplayLabel(prevLevelForEvolve)}
                  </span>
                </div>

                <ArrowRight className="h-8 w-8 text-[#D97706]" aria-hidden="true" />

                <div className="anim-evolve-pop flex flex-col items-center">
                  <div className="h-36 w-36 sm:h-48 sm:w-48">
                    <BirdSprite level={level} className="h-full w-full" />
                  </div>
                  <span className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#D97706]">
                    {currentLevelLabel}
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base font-bold text-[#5C4634]">
                {currentStage.tagline}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm font-extrabold">
                <span className="text-[#059669]">HP +30 かいふく！</span>
                <span aria-hidden="true" className="text-[#C7B7A0]">·</span>
                <span className="text-[#2D1F14]">つぎから もんだいが むずかしくなるよ！</span>
              </div>

              <button
                type="button"
                onClick={handleContinueFromEvolution}
                className="mt-6 flex items-center gap-2 rounded-2xl border-[3px] border-[#2D1F14] bg-[#10B981] px-8 py-3.5 text-lg font-extrabold text-white shadow-[0_4px_0_#2D1F14] transition-transform hover:-translate-y-0.5 active:translate-y-1 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-white" aria-hidden="true" />
                つぎの バトルへ！
              </button>
            </div>
          </div>
        )}

        {/* ======================== GAME OVER ======================== */}
        {phase === 'GAME_OVER' && (
          <div className="relative flex h-full w-full items-center justify-center p-4 sm:p-6">
            {renderBackdrop(true)}

            <div className="relative z-10 w-full max-w-xl rounded-3xl border-[4px] border-[#2D1F14] bg-[#FFFDF7] p-6 sm:p-8 text-center shadow-[0_12px_0_rgba(45,31,20,0.28)]">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#2D1F14]">
                おつかれさま！
              </h2>
              <p className="mt-1 text-sm font-bold text-[#78604A]">
                {lastRunRank >= 1 && lastRunRank <= 10
                  ? `ランキング ${lastRunRank}いに ランクインしたよ！ すごい！`
                  : 'たくさん けいさん がんばったね！'}
              </p>

              <div className="my-4 flex flex-col items-center">
                <BirdSprite level={level} className="h-32 w-32 sm:h-36 sm:w-36" />
                <div className="mt-1 text-lg font-extrabold text-[#D97706]">
                  Lv.{level} {currentLevelLabel}
                </div>
              </div>

              {/* Clean unboxed score readout */}
              <div className="grid grid-cols-3 gap-2 border-y-2 border-[#EFE6D7] py-4">
                <div>
                  <div className="text-xs font-bold text-[#78604A]">スコア</div>
                  <div className="font-num text-2xl sm:text-3xl font-bold text-[#2D1F14] tabular-nums">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-[#78604A]">せいかい</div>
                  <div className="font-num text-2xl sm:text-3xl font-bold text-[#059669] tabular-nums">
                    {correctCount}もん
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-[#78604A]">さいだいコンボ</div>
                  <div className="font-num text-2xl sm:text-3xl font-bold text-[#D97706] tabular-nums">
                    {maxCombo}
                  </div>
                </div>
              </div>

              {/* Name edit synced with saved ranking */}
              <div className="mt-4 flex items-center justify-center gap-2">
                <label htmlFor="gameover-name" className="text-xs font-extrabold text-[#78604A] whitespace-nowrap">
                  なまえ：
                </label>
                <input
                  id="gameover-name"
                  type="text"
                  maxLength={12}
                  value={playerName}
                  onChange={(e) => handleRenameLastRun(e.target.value)}
                  placeholder="ゆうしゃ"
                  className="w-44 rounded-xl border-2 border-[#2D1F14] bg-[#FAF5E9] px-3 py-1.5 text-sm font-extrabold text-[#2D1F14] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="flex items-center gap-2 rounded-2xl border-[3px] border-[#2D1F14] bg-[#10B981] px-6 py-3 text-base font-extrabold text-white shadow-[0_4px_0_#2D1F14] transition-transform hover:-translate-y-0.5 active:translate-y-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-5 w-5" aria-hidden="true" />
                  もういちど あそぶ！
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setRankingOpen(true);
                  }}
                  className="flex items-center gap-2 rounded-2xl border-[3px] border-[#2D1F14] bg-[#FDE047] px-5 py-3 text-base font-extrabold text-[#2D1F14] shadow-[0_4px_0_#2D1F14] transition-transform hover:-translate-y-0.5 active:translate-y-1 cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                  ランキング
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#2D1F14] bg-[#F5EFE2] px-4 py-3 text-sm font-extrabold text-[#2D1F14] transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  タイトルへ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================== PAUSE OVERLAY ======================== */}
        {phase === 'PLAYING' && paused && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2D1F14]/50 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-sm rounded-3xl border-[3px] border-[#2D1F14] bg-[#FFFDF7] p-7 text-center shadow-[0_10px_0_rgba(45,31,20,0.28)]">
              <h2 className="text-2xl font-extrabold text-[#2D1F14]">いちじていし</h2>
              <p className="mt-1 text-xs font-bold text-[#78604A]">
                じかんと HPは とまっているよ
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPaused(false);
                    sound.playClick();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-[#2D1F14] bg-[#10B981] py-3 text-base font-extrabold text-white shadow-[0_4px_0_#2D1F14] cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-white" aria-hidden="true" />
                  ゲームを つづける
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#2D1F14] bg-[#FDE047] py-2.5 text-sm font-extrabold text-[#2D1F14] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  はじめから やりなおす
                </button>
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#2D1F14] bg-[#F5EFE2] py-2.5 text-sm font-extrabold text-[#2D1F14] cursor-pointer"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  タイトルへ もどる
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Ranking Modal */}
      <RankingModal
        open={rankingOpen}
        rankings={rankings}
        highlightId={lastRunId}
        onClose={() => setRankingOpen(false)}
        onClear={handleClearRankings}
      />

      {/* Offline status notice */}
      <OfflineIndicator />
    </div>
  );
}
