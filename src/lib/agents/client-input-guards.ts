import { hasNumericExpression, parseBrazilianNumber } from "./number-parser";

const CLEAR_MESSAGE =
  "Não consegui entender sua resposta com segurança. Pode escrever novamente de forma mais clara?";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function lettersOnly(value: string) {
  return normalize(value).replace(/[^a-z]/g, "");
}

function hasEnoughLetters(text: string) {
  const letters = text.match(/[a-zà-ú]/gi) ?? [];
  return letters.length >= 3;
}

function hasVowel(text: string) {
  return /[aeiouáéíóúâêôãõà]/i.test(text);
}

function looksLikeGarbage(text: string) {
  const raw = normalize(text);
  const letters = lettersOnly(text);

  // Never treat clean numeric/unit/date/currency answers as garbage
  if (isPureNumericOrUnitAnswer(raw)) return false;

  if (letters.length < 4) return false;

  if (!hasVowel(letters)) return true;

  const vowelCount = (letters.match(/[aeiou]/g) ?? []).length;
  if (vowelCount / letters.length < 0.2) return true;

  if (/^(qwer|asdf|zxcv|qwr|rwq|dsaf|qfrrg|reafg|rw3qgr|qwr4tw)/i.test(raw)) {
    return true;
  }

  if (/^[bcdfghjklmnpqrstvwxyz]{4,}$/i.test(letters)) {
    return true;
  }

  return false;
}

/**
 * Recognizes answers that express numbers, quantities, durations, dates, percentages or currency
 * either with digits ("3", "3 anos", "6h", "R$ 3.500", "50%", "15/12/2026")
 * or written out in Portuguese ("três anos", "seis meses", "dez", "um ano e meio", "zero").
 */
function isPureNumericOrUnitAnswer(rawNormalized: string) {
  if (!rawNormalized) return false;

  // Date formats like 10/12/2026 or 10-12-2026
  if (/^\d{1,2}[\/\-]\d{1,2}([\/\-]\d{2,4})?$/.test(rawNormalized)) {
    return true;
  }

  // Pure number, currency, percentage, or number + short unit (e.g. "3", "12", "3h", "3 anos", "R$ 1.500,00", "50%")
  if (/^(r\$\s*)?-?\d+(?:[.,]\d+)*\s*(%|k|h|hr|hrs|d|m|a|anos?|mes|meses|dias?|horas?|semanas?|reais|real|mil|milhao|milhoes|pessoas?|colaboradores?|vagas?)?$/.test(rawNormalized)) {
    return true;
  }

  // Contains a valid parsed Brazilian number (digits OR por extenso) and no garbage consonant mash
  if (hasNumericExpression(rawNormalized) && parseBrazilianNumber(rawNormalized) !== null) {
    const tokens = rawNormalized.split(/[^a-z0-9]+/).filter(Boolean);
    const hasGibberishToken = tokens.some(
      (t) => !/\d/.test(t) && t.length >= 4 && !hasVowel(t)
    );
    if (!hasGibberishToken) return true;
  }

  return false;
}

function isLikelyQuickOption(text: string) {
  const raw = normalize(text);
  return ["sim", "nao", "não", "ok", "1", "2", "3", "4", "5"].includes(raw);
}

function isMeaningfulName(text: string) {
  const raw = text.trim();
  if (raw.length < 2) return false;
  if (!hasEnoughLetters(raw) && raw.length < 2) return false;
  if (looksLikeGarbage(raw)) return false;

  const words = raw
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean);

  if (!words.length) return false;

  const validWords = words.filter((word) =>
    /^[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9'’.\-&/]*$/.test(word)
  );

  // Still require at least 2 letters total for a real person/company/role name
  const letterCount = (raw.match(/[a-zà-ú]/gi) ?? []).length;
  if (letterCount < 2) return false;

  return validWords.length / words.length >= 0.6;
}

function isComprehensibleText(text: string) {
  const raw = text.trim();
  if (!raw) return false;

  const norm = normalize(raw);

  // Accept any valid numeric, duration, currency, percentage, or date expression (digits or por extenso)
  if (isPureNumericOrUnitAnswer(norm)) {
    return true;
  }

  if (raw.length < 2) return false;
  if (!hasEnoughLetters(raw) && !/\d/.test(raw)) return false;
  if (looksLikeGarbage(raw)) return false;

  const tokens = norm
    .split(/[^a-z0-9à-ú]+/i)
    .map((token) => token.trim())
    .filter(Boolean);

  if (!tokens.length) return false;

  let valid = 0;

  for (const token of tokens) {
    if (/\d/.test(token)) {
      valid += 1;
      continue;
    }

    if (
      [
        "de",
        "da",
        "do",
        "das",
        "dos",
        "e",
        "a",
        "o",
        "em",
        "no",
        "na",
        "rh",
        "ti",
        "dp",
        "um",
        "ja",
        "so",
        "ou",
      ].includes(token)
    ) {
      valid += 1;
      continue;
    }

    if (token.length >= 2 && hasVowel(token)) {
      valid += 1;
    }
  }

  return valid / tokens.length >= 0.6;
}

export function validateClientAgentInput(
  agentSlug: string,
  currentField: string | null | undefined,
  answer: string
) {
  const raw = answer.trim();
  if (!raw) return "Digite uma resposta para continuar.";

  const field = normalize(currentField ?? "");
  const normRaw = normalize(raw);

  // Fields expecting numbers, quantities, durations, dates, currency, or percentages
  // MUST be checked BEFORE name fields (e.g., "tempoEmpresa" contains "empresa"!)
  const isNumericOrTemporalField =
    /tempo|prazo|data|duracao|quantidade|qtd|numero|valor|custo|salario|hora|dia|mes|ano|idade|taxa|percent|meta|receita|entregas|contratac|cnpj|cpf/.test(
      field
    );

  if (isNumericOrTemporalField) {
    if (isPureNumericOrUnitAnswer(normRaw)) {
      return null;
    }
    // Also allow clear textual answers (e.g., "a definir", "fim do mês", "imediato")
    if (isComprehensibleText(raw)) {
      return null;
    }
    return CLEAR_MESSAGE;
  }

  const isNameField =
    !isNumericOrTemporalField &&
    /nome|empresa|cargo|area|área|lider|líder|responsavel|responsável|gestor|validador|validator/.test(
      field
    );

  if (isLikelyQuickOption(raw)) {
    if (isNameField) {
      return CLEAR_MESSAGE;
    }

    return null;
  }

  // Allow short professional abbreviations for area/cargo fields (rh, dp, ti, etc.)
  if (isNameField && /area|área|cargo/.test(field) && raw.length <= 5 && /^[a-zA-ZÀ-ÿ.\/ ]+$/i.test(raw)) {
    return null;
  }

  if (isNameField && !isMeaningfulName(raw)) {
    return CLEAR_MESSAGE;
  }

  const strictAgents = new Set([
    "taxa-aderencia-vaga",
    "onboarding-estrategico",
    "analista-pdi",
  ]);

  if (strictAgents.has(agentSlug) && !isComprehensibleText(raw)) {
    return CLEAR_MESSAGE;
  }

  if (agentSlug === "agente-teste-bigfive") {
    const fieldLower = field.toLowerCase();

    if (fieldLower === "telefone") {
      const digits = raw.replace(/\D/g, "");
      if (digits.length !== 10 && digits.length !== 11) {
        return "Telefone inválido. Por favor, insira um telefone válido com DDD (10 ou 11 números).";
      }
    }

    if (fieldLower === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(raw)) {
        return "E-mail inválido. Por favor, insira um e-mail no formato correto (exemplo@email.com).";
      }
    }

    if (fieldLower === "statusprofissional") {
      if (raw !== "1" && raw !== "2") {
        return "Opção inválida. Responda apenas 1 para Candidato ou 2 para Colaborador.";
      }
    }

    if (fieldLower === "sexo") {
      if (raw !== "1" && raw !== "2" && raw !== "3") {
        return "Opção inválida. Responda apenas 1, 2 ou 3.";
      }
    }

    if (/^q\d+$/.test(fieldLower)) {
      const num = parseBrazilianNumber(raw);
      if (num === null || !Number.isInteger(num) || num < 1 || num > 5) {
        return "Resposta inválida. Por favor, digite um número de 1 a 5.";
      }
    }
  }

  return null;
}
