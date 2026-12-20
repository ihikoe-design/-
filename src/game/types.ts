export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'EVOLVING' | 'GAME_OVER';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  sublabel: string;
  startLevel: number; // 1-based stage index
  timerBonus: number; // added seconds per question
  drainPerSecond: number; // HP lost per second after timeout
  wrongDamage: number; // HP lost on wrong answer
  scoreMultiplier: number;
}

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    label: 'やさしい',
    sublabel: 'じかん たっぷり・ゆっくり ちょうせん',
    startLevel: 1,
    timerBonus: 6,
    drainPerSecond: 7,
    wrongDamage: 8,
    scoreMultiplier: 1.0,
  },
  {
    id: 'normal',
    label: 'ふつう',
    sublabel: 'おすすめ！ バランスよく レベルアップ',
    startLevel: 1,
    timerBonus: 0,
    drainPerSecond: 11,
    wrongDamage: 12,
    scoreMultiplier: 1.2,
  },
  {
    id: 'hard',
    label: 'むずかしい',
    sublabel: 'Lv.2から スタート・スコア 1.6ばい！',
    startLevel: 2,
    timerBonus: -3,
    drainPerSecond: 15,
    wrongDamage: 15,
    scoreMultiplier: 1.6,
  },
];

export interface BirdStage {
  stage: number; // 1..5
  name: string;
  tagline: string;
  attackName: string;
  imageUrl: string;
  flying: boolean;
  accentHex: string;
  projectileColor: string;
  baseTimeSeconds: number;
  maxHpBonus: number;
  /** Normalized [x, y] interior white pockets to cut out on canvas */
  extraSeeds?: Array<[number, number]>;
}

export const QUESTIONS_PER_EVOLUTION = 10;

export const ARENA_BG_URL = '/src/assets/images/arena_meadow_bg_1797757429698.jpg';

export const BIRD_STAGES: BirdStage[] = [
  {
    stage: 1,
    name: 'ひよこ',
    tagline: 'げんきいっぱい！ ちいさな ゆうしゃ',
    attackName: 'ピヨピヨアタック',
    imageUrl: '/src/assets/images/bird_1_chick_1797757423695.jpg',
    flying: false,
    accentHex: '#F59E0B',
    projectileColor: '#FBBF24',
    baseTimeSeconds: 18,
    maxHpBonus: 0,
  },
  {
    stage: 2,
    name: 'にわとり',
    tagline: 'つよくて たのもしい まきばの ヒーロー',
    attackName: 'コケコッコースラッシュ',
    imageUrl: '/src/assets/images/bird_2_chicken_1797757424058.jpg',
    flying: false,
    accentHex: '#EA580C',
    projectileColor: '#F97316',
    baseTimeSeconds: 20,
    maxHpBonus: 10,
    extraSeeds: [
      [0.32, 0.42],
      [0.24, 0.48],
    ],
  },
  {
    stage: 3,
    name: 'はやぶさ',
    tagline: 'かぜのように はやい そらの せんし',
    attackName: 'はやぶさウィンド',
    imageUrl: '/src/assets/images/bird_3_falcon_1797757422695.jpg',
    flying: true,
    accentHex: '#0284C7',
    projectileColor: '#38BDF8',
    baseTimeSeconds: 24,
    maxHpBonus: 20,
  },
  {
    stage: 4,
    name: 'おおわし',
    tagline: 'おおきな つばさの こがねの おうじゃ',
    attackName: 'ゴールデンストーム',
    imageUrl: '/src/assets/images/bird_4_eagle_1797757422167.jpg',
    flying: true,
    accentHex: '#B45309',
    projectileColor: '#F59E0B',
    baseTimeSeconds: 24,
    maxHpBonus: 30,
  },
  {
    stage: 5,
    name: 'フェニックス',
    tagline: 'でんせつの ほのおの ちょうじん！',
    attackName: 'フェニックスフレア',
    imageUrl: '/src/assets/images/bird_5_phoenix_1797757426650.jpg',
    flying: true,
    accentHex: '#DC2626',
    projectileColor: '#FB7185',
    baseTimeSeconds: 25,
    maxHpBonus: 40,
  },
];

export type EnemyKind = 'slime' | 'mushroom' | 'golem' | 'beetle' | 'crow' | 'dragon';

export interface EnemyInfo {
  kind: EnemyKind;
  name: string;
  tier: number;
  bodyColor: string;
  accentColor: string;
}

export const ENEMIES: EnemyInfo[] = [
  { kind: 'slime', name: 'ぷるんスライム', tier: 1, bodyColor: '#34D399', accentColor: '#059669' },
  { kind: 'mushroom', name: 'ぴょこキノコん', tier: 1, bodyColor: '#F472B6', accentColor: '#BE185D' },
  { kind: 'crow', name: 'いたずらカラス', tier: 2, bodyColor: '#475569', accentColor: '#1E293B' },
  { kind: 'golem', name: 'ゴロゴロいわお', tier: 3, bodyColor: '#94A3B8', accentColor: '#475569' },
  { kind: 'beetle', name: 'カブトキング', tier: 4, bodyColor: '#7C3AED', accentColor: '#4C1D95' },
  { kind: 'dragon', name: 'ちびドラゴン', tier: 5, bodyColor: '#EF4444', accentColor: '#991B1B' },
];

export type EquationToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '−' | '×' }
  | { type: 'blank' }
  | { type: 'eq' };

export interface MathQuestion {
  id: string;
  tokens: EquationToken[];
  answer: number;
  choices: number[];
  hint: string;
  patternLabel: string;
}

export interface RankingEntry {
  id: string;
  name: string;
  score: number;
  correctCount: number;
  maxStage: number;
  stageLabel: string;
  difficulty: DifficultyId;
  dateStr: string;
}

export function getBirdStageInfo(level: number): BirdStage {
  const clamped = Math.max(1, Math.min(BIRD_STAGES.length, level));
  return BIRD_STAGES[clamped - 1];
}

export function getLevelDisplayLabel(level: number): string {
  const stage = getBirdStageInfo(level);
  if (level <= BIRD_STAGES.length) {
    return stage.name;
  }
  const stars = level - BIRD_STAGES.length + 1;
  return `${stage.name} ★${stars}`;
}
