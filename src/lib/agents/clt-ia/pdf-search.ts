import fs from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { CLT_IA_SYSTEM_PROMPT } from "./system-prompt";

export type StoredArticle = {
  article: string;
  text: string;
};

export type CltMatch = {
  article: string;
  theme: string;
  rigor: "NORMATIVO" | "CRÍTICO" | "PROIBITIVO";
  text: string;
  score: number;
};

const KNOWLEDGE_PATH = path.join(
  process.cwd(),
  "src",
  "lib",
  "agents",
  "clt-ia",
  "knowledge.json"
);

let cachePromise: Promise<StoredArticle[]> | null = null;

function normalize(value: string) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const TOPIC_RULES: Array<{
  pattern: RegExp;
  theme: string;
  boostArticles: string[];
}> = [
  {
    // Rescisão, demissão, dispensa, acerto, rescisão contratual, verbas rescisórias (including typos)
    pattern: /resci|resic|recis|demis|dispens|acerto|homolog|aviso\s*previo|termo\s*de\s*rescis|rescisao|verbas\s*rescisorias/i,
    theme: "Rescisão Contratual & Verbas Rescisórias",
    boostArticles: ["Art. 477.", "Art. 477-A.", "Art. 477-B.", "Art. 482.", "Art. 487."],
  },
  {
    // Férias, abono pecuniário, descanso anual
    pattern: /feria|abono\s*pecuniario|1\/3|terco\s*constitucional|vender\s*feria|venda\s*de\s*feria/i,
    theme: "Férias & Descanso Anual",
    boostArticles: ["Art. 129.", "Art. 130.", "Art. 134.", "Art. 137.", "Art. 142.", "Art. 143."],
  },
  {
    // Jornada, horas extras, banco de horas, intervalo, almoço
    pattern: /jornada|hora\s*extra|banco\s*de\s*horas|intervalo|intrajornada|interjornada|almoco|refeicao|adicional\s*noturno/i,
    theme: "Jornada de Trabalho & Horas Extras",
    boostArticles: ["Art. 58.", "Art. 59.", "Art. 59-A.", "Art. 66.", "Art. 71.", "Art. 73."],
  },
  {
    // Salário, remuneração, descontos, holerite, equiparação
    pattern: /salario|remuneracao|desconto|adiantamento|holerite|equiparacao|comissao|gorjeta|5o\s*dia\s*util/i,
    theme: "Remuneração & Salário",
    boostArticles: ["Art. 457.", "Art. 458.", "Art. 459.", "Art. 461.", "Art. 462."],
  },
  {
    // CTPS, carteira de trabalho, anotação, registro
    pattern: /ctps|carteira\s*de\s*trabalho|anotacao|assinar\s*carteira|registro\s*do\s*empregado/i,
    theme: "Carteira de Trabalho (CTPS) & Registro",
    boostArticles: ["Art. 13.", "Art. 29."],
  },
  {
    // Justa causa, falta grave
    pattern: /justa\s*causa|falta\s*grave|incontinencia|desidia|insubordinacao|improbidade/i,
    theme: "Justa Causa & Faltas Graves",
    boostArticles: ["Art. 482.", "Art. 493."],
  },
  {
    // Contrato de experiência, período de teste
    pattern: /experiencia|periodo\s*de\s*teste|contrato\s*de\s*experiencia/i,
    theme: "Contrato de Experiência",
    boostArticles: ["Art. 443.", "Art. 445.", "Art. 451."],
  },
  {
    // Estabilidade, gestante, maternidade, cipa
    pattern: /estabilidade|gestante|gravida|gravidez|maternidade|cipa|acidente\s*de\s*trabalho/i,
    theme: "Estabilidade Provisória & Proteção ao Trabalho",
    boostArticles: ["Art. 391.", "Art. 391-A.", "Art. 392."],
  },
];

function inferTheme(query: string): string {
  const q = normalize(query);
  for (const rule of TOPIC_RULES) {
    if (rule.pattern.test(q)) {
      return rule.theme;
    }
  }
  return "Legislação Trabalhista (CLT)";
}

function inferRigor(article: string): "NORMATIVO" | "CRÍTICO" | "PROIBITIVO" {
  const a = normalize(article);
  if (a.includes("482") || a.includes("493")) return "PROIBITIVO";
  if (a.includes("477") || a.includes("29") || a.includes("59")) return "CRÍTICO";
  return "NORMATIVO";
}

async function loadKnowledge(): Promise<StoredArticle[]> {
  if (!cachePromise) {
    cachePromise = fs
      .readFile(KNOWLEDGE_PATH, "utf8")
      .then((content: string) => JSON.parse(content) as StoredArticle[]);
  }
  return cachePromise;
}

export async function searchCltKnowledge(
  query: string,
  historyContext?: string
): Promise<{
  theme: string;
  matches: CltMatch[];
}> {
  const knowledge = await loadKnowledge();
  const fullSearch = normalize(`${historyContext || ""} ${query}`);
  const qNorm = normalize(query);

  let detectedTheme = "Legislação Trabalhista (CLT)";
  const boostedList: string[] = [];

  for (const rule of TOPIC_RULES) {
    if (rule.pattern.test(fullSearch)) {
      detectedTheme = rule.theme;
      boostedList.push(...rule.boostArticles);
    }
  }

  // Specific contextual booster rules
  const extraBoosts: string[] = [];
  if (fullSearch.includes("vender") || fullSearch.includes("abono")) {
    extraBoosts.push("Art. 143.");
  }
  if (fullSearch.includes("assinar") || fullSearch.includes("anotacao") || fullSearch.includes("admissao")) {
    extraBoosts.push("Art. 29.");
  }
  if (fullSearch.includes("almoco") || fullSearch.includes("intervalo")) {
    extraBoosts.push("Art. 71.");
  }
  if (fullSearch.includes("hora extra") || fullSearch.includes("porcentagem")) {
    extraBoosts.push("Art. 59.");
  }
  if (
    (fullSearch.includes("prazo") || fullSearch.includes("dias") || fullSearch.includes("quando") || fullSearch.includes("pagar")) &&
    (fullSearch.includes("resci") || fullSearch.includes("demis") || fullSearch.includes("dispens") || fullSearch.includes("acerto") || fullSearch.includes("resic") || fullSearch.includes("recis"))
  ) {
    extraBoosts.push("Art. 477.");
  }

  const matches = knowledge
    .map((item: StoredArticle) => {
      let score = 0;
      const aNorm = normalize(item.article);
      const tNorm = normalize(item.text);

      // Direct article match: "art 477" or "artigo 477"
      const artMatch = fullSearch.match(/art(?:igo)?\.?\s*(\d+[a-z\-º]*)/i);
      if (artMatch) {
        const num = artMatch[1];
        if (aNorm.includes(num)) {
          score += 250;
        }
      }

      if (extraBoosts.includes(item.article)) {
        score += 200;
      }

      if (boostedList.includes(item.article)) {
        score += 100;
      }

      const tokens = qNorm.split(/[^a-z0-9]+/i).filter((t) => t.length >= 3);
      for (const token of tokens) {
        if (tNorm.includes(token)) score += 4;
        if (aNorm.includes(token)) score += 12;
      }

      return {
        article: item.article,
        text: item.text,
        score,
        rigor: inferRigor(item.article),
        theme: detectedTheme,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return { theme: detectedTheme, matches };
}

export function formatCltAnswer(query: string, matches: CltMatch[]): string {
  if (!matches.length) {
    return "Tema ou artigo não localizado na base atual da CLT.";
  }

  const theme = inferTheme(query);
  const primary = matches[0];

  return [
    `🎯 Tema: ${theme}`,
    "",
    `📝 Síntese Legal (${primary.article}):`,
    primary.text.length > 600 ? `${primary.text.slice(0, 600)}...` : primary.text,
    "",
    "⚖️ Artigos Relacionados na Íntegra:",
    matches.map((m) => `### ${m.article}\n${m.text}`).join("\n\n"),
  ].join("\n");
}

export async function generateCltAnswer({
  query,
  history = [],
  matches,
}: {
  query: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  matches: CltMatch[];
}): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    console.warn("[CLT_IA] OPENAI_API_KEY não configurada. Usando fallback estático.");
    return formatCltAnswer(query, matches);
  }

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const contextArticles = matches.length
      ? matches
          .map(
            (m) =>
              `=== ${m.article} (Tema: ${m.theme} | Rigor: ${m.rigor}) ===\n${m.text}`
          )
          .join("\n\n")
      : "Nenhum artigo específico localizado.";

    // Take only the last 6 messages of history to keep context focused
    const recentHistory = (history || [])
      .filter((h) => h.content && h.content !== "intro")
      .slice(-6);

    const messagesPayload: Array<{
      role: "system" | "user" | "assistant";
      content: string;
    }> = [
      { role: "system", content: CLT_IA_SYSTEM_PROMPT },
      ...recentHistory,
      {
        role: "user",
        content: `DÚVIDA DO USUÁRIO:
${query}

ARTIGOS DA CLT DISPONÍVEIS NA BASE LOCAL:
${contextArticles}

Por favor, responda com a máxima objetividade, iniciando com a resposta direta à pergunta do usuário, apresentando as regras práticas e citando a fundamentação legal da CLT conforme as diretrizes.`,
      },
    ];

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: messagesPayload,
      temperature: 0.1,
      max_tokens: 1200,
    });

    const responseText = completion.choices[0]?.message?.content?.trim();
    if (!responseText) {
      throw new Error("Resposta vazia da OpenAI");
    }

    return responseText;
  } catch (error) {
    console.error("[CLT_IA_OPENAI_ERROR]", error);
    return formatCltAnswer(query, matches);
  }
}
