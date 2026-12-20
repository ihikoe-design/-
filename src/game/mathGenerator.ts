import { EquationToken, MathQuestion } from './types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildChoices(answer: number, spread = 5): number[] {
  const set = new Set<number>([answer]);
  // Classic kid-friendly plausible distractors (±1, ±2, ±3, ±10 for bigger answers)
  const candidateOffsets = [
    -3, -2, -1, 1, 2, 3,
    ...(answer >= 12 ? [-10, 10, -4, 4, -5, 5] : [-4, 4, 5]),
    -spread, spread,
  ];
  const shuffledOffsets = shuffle(candidateOffsets);

  for (const offset of shuffledOffsets) {
    if (set.size >= 4) break;
    const candidate = answer + offset;
    if (candidate >= 1 && candidate !== answer) {
      set.add(candidate);
    }
  }

  let fallback = 1;
  while (set.size < 4) {
    if (!set.has(answer + fallback)) {
      set.add(answer + fallback);
    }
    fallback++;
  }

  return shuffle(Array.from(set));
}

let seq = 0;

/**
 * Generates a fill-in-the-blank (□) equation scaled to the bird's level.
 * Level 1 (ひよこ): Simple 2-term equations within 20 (e.g., □ + 5 = 12, 14 - □ = 9)
 * Level 2 (にわとり): Bigger 2-term equations within 35 (e.g., □ + 12 = 17, 25 - □ = 16)
 * Level 3 (はやぶさ): 3-term equations including user's example style (e.g., 12 - □ + 20 = 25)
 * Level 4 (おおわし): Harder 3-term equations up to 50 (e.g., 24 - □ + 18 = 31)
 * Level 5+ (フェニックス): Big 3-term equations & gentle multiplication (e.g., 3 × □ + 5 = 20)
 */
export function generateQuestion(level: number, lastSignature?: string): MathQuestion {
  for (let attempt = 0; attempt < 12; attempt++) {
    const q = createQuestionForLevel(level);
    const sig = q.tokens.map((t) => (t.type === 'num' ? t.value : t.type === 'op' ? t.value : t.type)).join('');
    if (sig !== lastSignature) {
      return q;
    }
  }
  return createQuestionForLevel(level);
}

function createQuestionForLevel(level: number): MathQuestion {
  seq += 1;
  const id = `q_${seq}_${Date.now()}`;

  // LEVEL 1: ひよこ — 2-term easy □ equations (numbers up to ~20)
  if (level <= 1) {
    const pattern = randInt(1, 4);
    if (pattern === 1) {
      // □ + a = result
      const answer = randInt(2, 10);
      const a = randInt(2, 10);
      const result = answer + a;
      return {
        id,
        tokens: [
          { type: 'blank' },
          { type: 'op', value: '+' },
          { type: 'num', value: a },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 4),
        hint: `ヒント：${result} から ${a} を ひいてみよう！`,
        patternLabel: 'たしざんの □',
      };
    }
    if (pattern === 2) {
      // a + □ = result
      const a = randInt(2, 10);
      const answer = randInt(2, 10);
      const result = a + answer;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '+' },
          { type: 'blank' },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 4),
        hint: `ヒント：${a} に いくつ たすと ${result} に なるかな？`,
        patternLabel: 'たしざんの □',
      };
    }
    if (pattern === 3) {
      // a - □ = result
      const result = randInt(2, 10);
      const answer = randInt(2, 9);
      const a = result + answer;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '−' },
          { type: 'blank' },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 4),
        hint: `ヒント：${a} から ${result} を ひいてみよう！`,
        patternLabel: 'ひきざんの □',
      };
    }
    // □ - a = result
    const a = randInt(2, 8);
    const result = randInt(2, 10);
    const answer = a + result;
    return {
      id,
      tokens: [
        { type: 'blank' },
        { type: 'op', value: '−' },
        { type: 'num', value: a },
        { type: 'eq' },
        { type: 'num', value: result },
      ],
      answer,
      choices: buildChoices(answer, 4),
      hint: `ヒント：${result} と ${a} を たしてみよう！`,
      patternLabel: 'ひきざんの □',
    };
  }

  // LEVEL 2: にわとり — Larger 2-term □ equations (like □ + 12 = 17) + occasional easy 3-term
  if (level === 2) {
    const pattern = randInt(1, 5);
    if (pattern === 1) {
      const answer = randInt(3, 14);
      const a = randInt(6, 16);
      const result = answer + a;
      return {
        id,
        tokens: [
          { type: 'blank' },
          { type: 'op', value: '+' },
          { type: 'num', value: a },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：${result} − ${a} を けいさんしてみよう！`,
        patternLabel: 'おおきな たしざん',
      };
    }
    if (pattern === 2) {
      const a = randInt(6, 18);
      const answer = randInt(4, 14);
      const result = a + answer;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '+' },
          { type: 'blank' },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：${result} − ${a} は いくつかな？`,
        patternLabel: 'おおきな たしざん',
      };
    }
    if (pattern === 3) {
      const result = randInt(5, 16);
      const answer = randInt(4, 13);
      const a = result + answer;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '−' },
          { type: 'blank' },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：${a} − ${result} を けいさんしてみよう！`,
        patternLabel: 'おおきな ひきざん',
      };
    }
    if (pattern === 4) {
      const a = randInt(4, 13);
      const result = randInt(5, 16);
      const answer = a + result;
      return {
        id,
        tokens: [
          { type: 'blank' },
          { type: 'op', value: '−' },
          { type: 'num', value: a },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：${result} + ${a} を けいさんしてみよう！`,
        patternLabel: 'おおきな ひきざん',
      };
    }
    // Gentle 3-term intro: □ + a + b = result
    const answer = randInt(2, 9);
    const a = randInt(3, 8);
    const b = randInt(3, 8);
    const result = answer + a + b;
    return {
      id,
      tokens: [
        { type: 'blank' },
        { type: 'op', value: '+' },
        { type: 'num', value: a },
        { type: 'op', value: '+' },
        { type: 'num', value: b },
        { type: 'eq' },
        { type: 'num', value: result },
      ],
      answer,
      choices: buildChoices(answer, 4),
      hint: `ヒント：まず ${a} + ${b} = ${a + b} だよ！`,
      patternLabel: '3つの けいさん',
    };
  }

  // LEVEL 3: はやぶさ — 3-term equations like 12 - □ + 20 = 25!
  if (level === 3) {
    const pattern = randInt(1, 4);
    if (pattern === 1) {
      // a - □ + b = result (exact user example pattern!)
      const a = randInt(8, 16);
      const answer = randInt(2, a - 1);
      const b = randInt(6, 20);
      const result = a - answer + b;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '−' },
          { type: 'blank' },
          { type: 'op', value: '+' },
          { type: 'num', value: b },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：まず ${a} + ${b} = ${a + b} にして、${result} を ひこう！`,
        patternLabel: '3つの まぜまぜ',
      };
    }
    if (pattern === 2) {
      // □ + a - b = result
      const answer = randInt(3, 14);
      const a = randInt(6, 15);
      const b = randInt(3, Math.min(10, a + answer - 3));
      const result = answer + a - b;
      return {
        id,
        tokens: [
          { type: 'blank' },
          { type: 'op', value: '+' },
          { type: 'num', value: a },
          { type: 'op', value: '−' },
          { type: 'num', value: b },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：まず ${a} − ${b} = ${a - b} を かんがえてみよう！`,
        patternLabel: '3つの まぜまぜ',
      };
    }
    if (pattern === 3) {
      // a + □ - b = result
      const a = randInt(6, 16);
      const answer = randInt(3, 12);
      const b = randInt(3, a + answer - 4);
      const result = a + answer - b;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '+' },
          { type: 'blank' },
          { type: 'op', value: '−' },
          { type: 'num', value: b },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 5),
        hint: `ヒント：${result} に ${b} を たすと、${a} + □ に なるよ！`,
        patternLabel: '3つの まぜまぜ',
      };
    }
    // a + b - □ = result
    const a = randInt(8, 18);
    const b = randInt(6, 16);
    const sum = a + b;
    const answer = randInt(3, Math.min(14, sum - 5));
    const result = sum - answer;
    return {
      id,
      tokens: [
        { type: 'num', value: a },
        { type: 'op', value: '+' },
        { type: 'num', value: b },
        { type: 'op', value: '−' },
        { type: 'blank' },
        { type: 'eq' },
        { type: 'num', value: result },
      ],
      answer,
      choices: buildChoices(answer, 5),
      hint: `ヒント：まず ${a} + ${b} = ${sum} を だしてみよう！`,
      patternLabel: '3つの まぜまぜ',
    };
  }

  // LEVEL 4: おおわし — Harder 3-term equations up to ~55
  if (level === 4) {
    const pattern = randInt(1, 4);
    if (pattern === 1) {
      // a - □ + b = result (bigger)
      const a = randInt(14, 29);
      const answer = randInt(4, Math.min(16, a - 2));
      const b = randInt(11, 25);
      const result = a - answer + b;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '−' },
          { type: 'blank' },
          { type: 'op', value: '+' },
          { type: 'num', value: b },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 6),
        hint: `ヒント：${a} + ${b} = ${a + b} から ${result} を ひくと？`,
        patternLabel: 'ちょうせん 3こう',
      };
    }
    if (pattern === 2) {
      // □ - a + b = result
      const a = randInt(7, 16);
      const answer = randInt(a + 3, a + 17);
      const b = randInt(8, 22);
      const result = answer - a + b;
      return {
        id,
        tokens: [
          { type: 'blank' },
          { type: 'op', value: '−' },
          { type: 'num', value: a },
          { type: 'op', value: '+' },
          { type: 'num', value: b },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 6),
        hint: `ヒント：${result} − ${b} に ${a} を たしてみよう！`,
        patternLabel: 'ちょうせん 3こう',
      };
    }
    if (pattern === 3) {
      // a + b - □ = result (bigger)
      const a = randInt(14, 28);
      const b = randInt(12, 24);
      const sum = a + b;
      const answer = randInt(6, 22);
      const result = sum - answer;
      return {
        id,
        tokens: [
          { type: 'num', value: a },
          { type: 'op', value: '+' },
          { type: 'num', value: b },
          { type: 'op', value: '−' },
          { type: 'blank' },
          { type: 'eq' },
          { type: 'num', value: result },
        ],
        answer,
        choices: buildChoices(answer, 6),
        hint: `ヒント：まず ${a} + ${b} = ${sum} を けいさんしよう！`,
        patternLabel: 'ちょうせん 3こう',
      };
    }
    // Gentle multiplication intro: k × □ = result or □ × k = result
    const k = pick([2, 3, 4, 5]);
    const answer = randInt(3, 9);
    const result = k * answer;
    const isLeft = Math.random() < 0.5;
    const tokens: EquationToken[] = isLeft
      ? [
          { type: 'blank' },
          { type: 'op', value: '×' },
          { type: 'num', value: k },
          { type: 'eq' },
          { type: 'num', value: result },
        ]
      : [
          { type: 'num', value: k },
          { type: 'op', value: '×' },
          { type: 'blank' },
          { type: 'eq' },
          { type: 'num', value: result },
        ];
    return {
      id,
      tokens,
      answer,
      choices: buildChoices(answer, 3),
      hint: `ヒント：${k} の だんで ${result} に なる かずは？`,
      patternLabel: 'かけざん チャレンジ',
    };
  }

  // LEVEL 5+: フェニックス — Master mix of large 3-term equations & combined multiply+add/sub
  const extraScale = Math.min(20, (level - 5) * 4);
  const pattern = randInt(1, 4);
  if (pattern === 1) {
    // k × □ + b = result
    const k = pick([2, 3, 4, 5]);
    const answer = randInt(2, 9);
    const b = randInt(3, 15 + extraScale);
    const result = k * answer + b;
    return {
      id,
      tokens: [
        { type: 'num', value: k },
        { type: 'op', value: '×' },
        { type: 'blank' },
        { type: 'op', value: '+' },
        { type: 'num', value: b },
        { type: 'eq' },
        { type: 'num', value: result },
      ],
      answer,
      choices: buildChoices(answer, 3),
      hint: `ヒント：まず ${result} − ${b} = ${result - b} を つくろう！`,
      patternLabel: 'でんせつの けいさん',
    };
  }
  if (pattern === 2) {
    // a - □ + b = result (large)
    const a = randInt(20, 38 + extraScale);
    const answer = randInt(6, 22);
    const b = randInt(14, 30 + extraScale);
    const result = a - answer + b;
    return {
      id,
      tokens: [
        { type: 'num', value: a },
        { type: 'op', value: '−' },
        { type: 'blank' },
        { type: 'op', value: '+' },
        { type: 'num', value: b },
        { type: 'eq' },
        { type: 'num', value: result },
      ],
      answer,
      choices: buildChoices(answer, 6),
      hint: `ヒント：${a} + ${b} = ${a + b} から ${result} を ひこう！`,
      patternLabel: 'でんせつの 3こう',
    };
  }
  if (pattern === 3) {
    // a + □ - b = result (large)
    const a = randInt(18, 34 + extraScale);
    const answer = randInt(6, 20);
    const b = randInt(10, 24);
    const result = a + answer - b;
    return {
      id,
      tokens: [
        { type: 'num', value: a },
        { type: 'op', value: '+' },
        { type: 'blank' },
        { type: 'op', value: '−' },
        { type: 'num', value: b },
        { type: 'eq' },
        { type: 'num', value: result },
      ],
      answer,
      choices: buildChoices(answer, 6),
      hint: `ヒント：まず ${a} − ${b} = ${a - b} を けいさんしよう！`,
      patternLabel: 'でんせつの 3こう',
    };
  }
  // □ × k - b = result
  const k = pick([2, 3, 4, 5]);
  const answer = randInt(4, 9);
  const b = randInt(2, Math.min(12, k * answer - 3));
  const result = k * answer - b;
  return {
    id,
    tokens: [
      { type: 'blank' },
      { type: 'op', value: '×' },
      { type: 'num', value: k },
      { type: 'op', value: '−' },
      { type: 'num', value: b },
      { type: 'eq' },
      { type: 'num', value: result },
    ],
    answer,
    choices: buildChoices(answer, 3),
    hint: `ヒント：まず ${result} + ${b} = ${result + b} を つくろう！`,
    patternLabel: 'でんせつの けいさん',
  };
}
