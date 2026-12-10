const UNITS: Record<string, number> = {
  zero: 0,
  nenhum: 0,
  nenhuma: 0,
  nada: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
};

const TEENS: Record<string, number> = {
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  quatorze: 14,
  catorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
};

const TENS: Record<string, number> = {
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
};

const HUNDREDS: Record<string, number> = {
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  trezentas: 300,
  quatrocentos: 400,
  quatrocentas: 400,
  quinhentos: 500,
  quinhentas: 500,
  seiscentos: 600,
  seiscentas: 600,
  setecentos: 700,
  setecentas: 700,
  oitocentos: 800,
  oitocentas: 800,
  novecentos: 900,
  novecentas: 900,
};

const ALL_NUMBER_WORDS = new Set([
  ...Object.keys(UNITS),
  ...Object.keys(TEENS),
  ...Object.keys(TENS),
  ...Object.keys(HUNDREDS),
  "mil",
  "milhao",
  "milhoes",
  "meio",
  "meia",
]);

function normalizePt(value: string): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Parses a numeric value from Brazilian Portuguese text.
 * Supports:
 *  - Pure digits & formatted numbers: "3", "10", "1.500", "R$ 3.500,50", "50%", "3 anos", "160h"
 *  - Shorthands with multipliers: "5k", "3,5k", "10 mil", "2,5 milhões"
 *  - Numbers written in words (por extenso): "tres", "três anos", "vinte e cinco",
 *    "cento e sessenta", "dois mil e quinhentos", "um ano e meio", "zero", "nenhum"
 */
export function parseBrazilianNumber(input: string): number | null {
  const raw = normalizePt(input);
  if (!raw) return null;

  // 1. Check shorthand with k / mil / milhao attached to digits (e.g., "3,5k", "10 mil", "2,5 milhoes")
  const digitMultiplierMatch = raw.match(
    /(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:[.,]\d+)?)\s*(k|mil|milhao|milhoes)\b/
  );
  if (digitMultiplierMatch) {
    const baseStr = digitMultiplierMatch[1];
    const multWord = digitMultiplierMatch[2];
    const baseNum = parseRawDigitString(baseStr);
    if (baseNum !== null) {
      const mult = multWord === "milhao" || multWord === "milhoes" ? 1_000_000 : 1_000;
      // Check if there's an extra word-based remainder like "2 mil e quinhentos" or "2 mil e 500"
      const afterIndex = (digitMultiplierMatch.index ?? 0) + digitMultiplierMatch[0].length;
      const tail = raw.slice(afterIndex).trim();
      const tailVal = tail ? parseTailRemainder(tail) : 0;
      return baseNum * mult + tailVal;
    }
  }

  // 2. Check standard digits (handling pt-BR thousands dots vs decimal dots/commas)
  const cleanedDigits = raw
    .replace(/r\$/g, " ")
    .replace(/%/g, " ")
    .replace(/\b(reais|real|horas?|hrs?|dias?|mes|meses|anos?|semanas?|pessoas?|colaboradores?|vagas?|entregas?|vendas?|atendimentos?|por\s+cento)\b/g, " ")
    .trim();

  const digitMatches = cleanedDigits.match(/-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?/g);
  if (digitMatches && digitMatches.length > 0) {
    const parsed = parseRawDigitString(digitMatches[digitMatches.length - 1]);
    if (parsed !== null) {
      // Handle "1 ano e meio" / "2 horas e meia"
      if (/\be\s+(meio|meia)\b/.test(raw)) {
        return parsed + 0.5;
      }
      return parsed;
    }
  }

  // 3. Parse Portuguese words ("por extenso")
  const wordResult = parsePortugueseWords(raw);
  if (wordResult !== null) {
    return wordResult;
  }

  return null;
}

function parseRawDigitString(token: string): number | null {
  let s = token.trim();
  if (!s) return null;

  // Format: 1.500,50 or 1.500 (dots as thousands separators)
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (s.includes(",") && !s.includes(".")) {
    s = s.replace(",", ".");
  } else if (s.includes(",") && s.includes(".")) {
    // Fallback: remove dots, replace comma with dot
    s = s.replace(/\./g, "").replace(",", ".");
  }

  const num = Number(s);
  return Number.isFinite(num) ? num : null;
}

function parseTailRemainder(tail: string): number {
  const clean = tail.replace(/^e\s+/, "").trim();
  if (!clean) return 0;
  const digitMatch = clean.match(/^(\d+(?:[.,]\d+)?)/);
  if (digitMatch) {
    return parseRawDigitString(digitMatch[1]) ?? 0;
  }
  const wordVal = parsePortugueseWords(clean);
  return wordVal ?? 0;
}

function parsePortugueseWords(raw: string): number | null {
  const withoutPercentPhrase = raw.replace(/\bpor\s+cento\b/g, " ");
  const tokens = withoutPercentPhrase
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return null;

  let total = 0;
  let current = 0;
  let foundAny = false;
  let hasHalf = false;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (token === "e" || token === "de") {
      continue;
    }

    if (token in UNITS) {
      current += UNITS[token];
      foundAny = true;
      continue;
    }

    if (token in TEENS) {
      current += TEENS[token];
      foundAny = true;
      continue;
    }

    if (token in TENS) {
      current += TENS[token];
      foundAny = true;
      continue;
    }

    if (token in HUNDREDS) {
      current += HUNDREDS[token];
      foundAny = true;
      continue;
    }

    if (token === "mil") {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      foundAny = true;
      continue;
    }

    if (token === "milhao" || token === "milhoes") {
      total += (current === 0 ? 1 : current) * 1_000_000;
      current = 0;
      foundAny = true;
      continue;
    }

    if (token === "meio" || token === "meia") {
      if (foundAny) {
        hasHalf = true;
      } else {
        // Standalone "meia hora" / "meio ano" -> 0.5
        hasHalf = true;
        foundAny = true;
      }
      continue;
    }
  }

  if (!foundAny) return null;
  return total + current + (hasHalf ? 0.5 : 0);
}

/**
 * Returns true if the text contains a valid numeric expression (digits or PT-BR words).
 */
export function hasNumericExpression(input: string): boolean {
  const raw = normalizePt(input);
  if (!raw) return false;
  if (/\d/.test(raw)) return true;

  const tokens = raw.replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  return tokens.some((t) => ALL_NUMBER_WORDS.has(t));
}
