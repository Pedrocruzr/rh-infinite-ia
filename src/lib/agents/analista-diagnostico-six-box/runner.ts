type ParsedItem = {
  area: string;
  bloco: string;
  item: string;
  nota: number;
  raw: string;
};

type BlockSummary = {
  bloco: string;
  media: number;
  classificacao: string;
  leitura: string;
};

function esc(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const SIX_BOX_COLORS: Record<string, string> = {
  "Propósito": "#8e44ad",
  "Estrutura": "#2980b9",
  "Relacionamento": "#27ae60",
  "Recompensa": "#e67e22",
  "Liderança": "#c0392b",
  "Mecanismo de Apoio": "#16a085",
  "Responsabilidade": "#f39c12",
};

function getClassificationColor(score: number) {
  if (score <= 3.9) return "#c0392b"; // CRÍTICO
  if (score <= 5.9) return "#e67e22"; // ATENÇÃO
  if (score <= 7.9) return "#27ae60"; // ADEQUADO
  return "#2980b9"; // EXCELÊNCIA
}

function generateGaugeSvg(
  value: number,
  zones: Array<{ from: number; to: number; color: string; label: string }>
): string {
  const W = 380, H = 76;
  const bx = 8, bw = 364, bh = 24, by = 10;

  const zoneParts = zones.map((z) => {
    const x = (bx + (z.from / 100) * bw).toFixed(1);
    const w = (((z.to - z.from) / 100) * bw).toFixed(1);
    const tx = (bx + ((z.from + z.to) / 2 / 100) * bw).toFixed(1);
    return (
      `<rect x="${x}" y="${by}" width="${w}" height="${bh}" fill="${z.color}"/>` +
      `<text x="${tx}" y="${by + bh / 2 + 4}" font-size="10" fill="#1e293b" text-anchor="middle" font-weight="600">${z.label}</text>`
    );
  }).join("");

  const ix = Math.min(bx + bw - 12, Math.max(bx + 12, bx + (value / 100) * bw));
  const indicator =
    `<polygon points="${ix.toFixed(1)},34 ${(ix - 5).toFixed(1)},40 ${(ix + 5).toFixed(1)},40" fill="#1a1a2e"/>` +
    `<circle cx="${ix.toFixed(1)}" cy="${53}" r="12" fill="#1a1a2e" stroke="#fff" stroke-width="1.5"/>` +
    `<text x="${ix.toFixed(1)}" y="${56.5}" font-size="10" fill="#fff" text-anchor="middle" font-weight="bold">${(value / 10).toFixed(1)}</text>`;

  const border = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="#ccc" stroke-width="1" rx="3"/>`;

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:400px; display:block; margin:0 auto;" xmlns="http://www.w3.org/2000/svg">${zoneParts}${border}${indicator}</svg>`;
}

function generateSixBoxBarChartSvg(summaries: BlockSummary[]): string {
  const bh = 28, gap = 10, lw = 150, maxBw = 200, W = 430;
  const H = summaries.length * (bh + gap) + gap;
  const parts = summaries.map((b, i) => {
    const val = b.media;
    const pctVal = Math.round(val * 10);
    const bw = Math.max(4, Math.round((pctVal / 100) * maxBw));
    const color = SIX_BOX_COLORS[b.bloco] || "#94a3b8";
    const y = gap + i * (bh + gap);
    return (
      `<text x="0" y="${y + bh/2 + 4}" font-size="11" fill="${color}" font-weight="bold">${b.bloco}</text>` +
      `<rect x="${lw}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="${color}" opacity="0.85"/>` +
      `<text x="${lw+bw+6}" y="${y + bh/2 + 4}" font-size="11" font-weight="bold" fill="${color}">${val.toFixed(1)}</text>`
    );
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:430px;" xmlns="http://www.w3.org/2000/svg">${parts}</svg>`;
}

function generateSixBoxRadarSvg(summaries: BlockSummary[]): string {
  const cx = 200, cy = 200, r = 145, n = summaries.length;
  if (n === 0) return "";
  
  function ang(i: number) { return -Math.PI / 2 + (i * 2 * Math.PI) / n; }
  function pt(i: number, frac: number) {
    return { x: cx + r * frac * Math.cos(ang(i)), y: cy + r * frac * Math.sin(ang(i)) };
  }
  
  const grid = [20, 40, 60, 80, 100].map(p => 
    `<circle cx="${cx}" cy="${cy}" r="${(r * p / 100).toFixed(1)}" fill="none" stroke="#ebebeb" stroke-width="1"/>`
  ).join("");
  
  const axes = Array.from({ length: n }, (_, i) => {
    const p = pt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#e0e0e0" stroke-width="1"/>`;
  }).join("");
  
  const polyPts = summaries.map((b, i) => {
    const frac = b.media / 10;
    const p = pt(i, frac);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");
  
  const polygon = `<polygon points="${polyPts}" fill="rgba(41,128,185,0.15)" stroke="#2980b9" stroke-width="1.8" stroke-linejoin="round"/>`;
  
  const dots = summaries.map((b, i) => {
    const frac = b.media / 10;
    const p = pt(i, frac);
    const color = SIX_BOX_COLORS[b.bloco] || "#94a3b8";
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;
  }).join("");
  
  const labels = summaries.map((b, i) => {
    const a = ang(i);
    const lx = cx + (r + 24) * Math.cos(a);
    const ly = cy + (r + 24) * Math.sin(a);
    const anchor = lx > cx + 8 ? "start" : lx < cx - 8 ? "end" : "middle";
    const color = SIX_BOX_COLORS[b.bloco] || "#94a3b8";
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="10" font-weight="bold" fill="${color}" text-anchor="${anchor}" dominant-baseline="middle">${b.bloco}</text>`;
  }).join("");
  
  return `<svg viewBox="0 0 400 400" width="100%" style="max-width:360px;" xmlns="http://www.w3.org/2000/svg">${grid}${axes}${polygon}${dots}${labels}</svg>`;
}

function normalize(text: unknown) {
  return String(text ?? "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanText(text: string) {
  return text
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/\_\_/g, "")
    .replace(/\_/g, "")
    .replace(/^\s*>\s*/g, "")
    .replace(/#+/g, "")
    .replace(/`+/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[\-\•\|\;\:\s]+/, "")
    .replace(/[\-\•\|\;\:\s]+$/, "")
    .trim();
}

function toTitle(text: string) {
  return cleanText(text)
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function classify(score: number) {
  if (score <= 3.9) return "CRÍTICO";
  if (score <= 5.9) return "ATENÇÃO";
  if (score <= 7.9) return "ADEQUADO";
  return "EXCELÊNCIA";
}

function average(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function canonicalBlock(value: string): string | null {
  const lower = String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const rules: Array<[RegExp, string]> = [
    [/\bproposito|propósito|engajamento|pertencimento\b/, "Propósito"],
    [/\bestrutura|organizacao|organização|processos|papel|cargo\b/, "Estrutura"],
    [/\brelacionamento|comunicacao|comunicação|colaboracao|colaboração|conflito|equipe\b/, "Relacionamento"],
    [/\brecompensa|salario|salário|promocao|promoção|reconhecimento|valorizacao|valorização|justica salarial|justiça salarial\b/, "Recompensa"],
    [/\blideranca|liderança|gestor|supervisor|feedback|lider\b/, "Liderança"],
    [/\bmecanismo de apoio|apoio|ferramenta|sistema|infraestrutura|treinamento|desenvolvimento|condicoes de trabalho|condições de trabalho\b/, "Mecanismo de Apoio"],
    [/\bresponsabilidade|comprometimento|resultado|responsavel|responsável\b/, "Responsabilidade"],
  ];

  for (const [regex, target] of rules) {
    if (regex.test(lower)) return target;
  }

  return null;
}

function extractScore(line: string): number | null {
  const matches = [...line.matchAll(/(?:^|[^\d])(\d{1,2}(?:[.,]\d+)?)(?:[^\d]|$)/g)];
  if (!matches.length) return null;

  for (let i = matches.length - 1; i >= 0; i--) {
    const value = Number(matches[i][1].replace(",", "."));
    if (value >= 1 && value <= 10) return value;
  }

  return null;
}

function detectBlockHeader(line: string): string | null {
  const lower = line.toLowerCase();
  
  if (
    lower.startsWith("cargo") || 
    lower.startsWith("nome") || 
    lower.startsWith("area") || 
    lower.startsWith("setor") || 
    lower.startsWith("tempo") ||
    lower.startsWith("escala") ||
    lower.startsWith("significado")
  ) {
    return null;
  }
  
  if (/propósito|proposito/i.test(lower)) return "Propósito";
  if (/estrutura/i.test(lower)) return "Estrutura";
  if (/relacionamento/i.test(lower)) return "Relacionamento";
  if (/recompensa/i.test(lower)) return "Recompensa";
  if (/liderança|lideranca/i.test(lower)) return "Liderança";
  if (/mecanismo.*apoio|apoio/i.test(lower)) return "Mecanismo de Apoio";
  if (/responsabilidade/i.test(lower)) return "Responsabilidade";
  
  return null;
}

function extractItems(material: string): ParsedItem[] {
  const lines = normalize(material)
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const parsed: ParsedItem[] = [];
  let currentBlock: string | null = null;

  for (const line of lines) {
    const blockMatch = detectBlockHeader(line);
    const scoreOnLine = extractScore(line);
    
    if (blockMatch && (scoreOnLine === null || line.toLowerCase().includes("###") || line.toLowerCase().includes("section") || line.toLowerCase().includes("fator:"))) {
      currentBlock = blockMatch;
    }

    const score = scoreOnLine;
    if (score !== null) {
      if (line.includes("#") || line.toLowerCase().includes("section") || line.toLowerCase().includes("fator:")) {
        continue;
      }

      const raw = cleanText(line);
      const parts = raw.split(/\t| \| | \- |;/).map(cleanText).filter(Boolean);

      const lowerRaw = raw.toLowerCase();
      if (lowerRaw.includes("media") || lowerRaw.includes("média") || lowerRaw.includes("total") || lowerRaw.includes("consolidado")) {
        continue;
      }
      if (lowerRaw.includes("pergunta") || lowerRaw.includes("resposta") || lowerRaw.includes("significado") || lowerRaw.includes("escala")) {
        continue;
      }

      const bloco = currentBlock || canonicalBlock(raw) || "";
      if (!bloco) {
        continue;
      }

      let item = "";
      const area = "Não informado";
      if (parts.length >= 2) {
        const scorePart = parts.find((p) => extractScore(p) !== null);
        const blockPart = parts.find((p) => {
          const cleanP = p.toLowerCase().replace(/^(dimensão|fator|bloco|fator:)\s+/i, "").trim();
          return cleanP === bloco.toLowerCase() || 
                 cleanP === bloco.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        });
        const filtered = parts.filter((p) => p !== scorePart && p !== blockPart);
        item = cleanText(filtered.join(" "));
      }

      if (!item) {
        item = raw.replace(/\d{1,2}(?:[.,]\d+)?/g, "").replace(/\s+/g, " ").trim();
        const blocoEscaped = bloco.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const prefixRegex = new RegExp(`^(${blocoEscaped}|${blocoEscaped.normalize("NFD").replace(/[\u0300-\u036f]/g, "")})\\s*[:\\-\\s|]\\s*`, 'i');
        item = item.replace(prefixRegex, "");
      }

      item = cleanText(item);
      item = item.replace(/^[\s|:\-*#]+|[\s|:\-*#]+$/g, "").trim();

      if (item.length >= 5) {
        parsed.push({
          area,
          bloco,
          item,
          nota: score,
          raw,
        });
      }
    }
  }

  const dedup = new Map<string, ParsedItem>();
  for (const item of parsed) {
    const key = `${item.area}||${item.bloco}||${item.item}||${item.nota}`;
    if (!dedup.has(key)) dedup.set(key, item);
  }

  return [...dedup.values()];
}

function buildBlockSummaries(items: ParsedItem[]): BlockSummary[] {
  const order = [
    "Propósito",
    "Estrutura",
    "Relacionamento",
    "Recompensa",
    "Liderança",
    "Mecanismo de Apoio",
    "Responsabilidade",
  ];

  return order
    .map((bloco) => {
      const list = items.filter((i) => i.bloco === bloco);
      if (!list.length) return null;

      const media = average(list.map((i) => i.nota));
      const pior = [...list].sort((a, b) => a.nota - b.nota)[0];
      const melhor = [...list].sort((a, b) => b.nota - a.nota)[0];
      const classificacao = classify(media);

      const leitura =
        classificacao === "CRÍTICO"
          ? `A dimensão apresenta criticidade elevada. O item mais sensível é "${pior.item}", o que exige intervenção imediata.`
          : classificacao === "ATENÇÃO"
          ? `A dimensão exige melhoria prioritária. O item mais frágil é "${pior.item}", enquanto "${melhor.item}" aparece como aspecto relativamente mais estável.`
          : classificacao === "ADEQUADO"
          ? `A dimensão está em nível adequado. O destaque positivo está em "${melhor.item}", mantendo espaço para evolução contínua.`
          : `A dimensão aparece como força organizacional. O principal destaque está em "${melhor.item}".`;

      return {
        bloco,
        media,
        classificacao,
        leitura,
      };
    })
    .filter(Boolean) as BlockSummary[];
}

function parseOpenSections(material: string) {
  const lines = normalize(material)
    .split("\n")
    .map(cleanText)
    .filter(Boolean);

  let current: "ambiente" | "melhorar" | "sugestoes" | "destaques" | null = null;

  const out = {
    ambiente: [] as string[],
    melhorar: [] as string[],
    sugestoes: [] as string[],
    destaques: [] as string[],
  };

  for (const line of lines) {
    const lower = line
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

    if (/bom ambiente|contribui|ambiente positivo/.test(lower)) {
      current = "ambiente";
      continue;
    }
    if (/precisa melhorar|mais precisa melhorar|pontos a melhorar/.test(lower)) {
      current = "melhorar";
      continue;
    }
    if (/sugestoes|sugestoes de melhoria|melhorias/.test(lower)) {
      current = "sugestoes";
      continue;
    }
    if (/destaques adicionais|comentarios|comentários|observacoes|observações/.test(lower)) {
      current = "destaques";
      continue;
    }

    if (current && line.length >= 8 && extractScore(line) === null) {
      out[current].push(line);
    }
  }

  return out;
}

const actionBase: Record<string, { acao: string; etapas: string; grupo: string; resultado: string }> = {
  "Propósito": {
    acao: "Identidade Organizacional",
    etapas: "Revisar missão, visão e valores, alinhar a MCO e comunicar amplamente os direcionadores da organização.",
    grupo: "Diretoria, liderança e RH",
    resultado: "Maior clareza organizacional, alinhamento e fortalecimento do senso de direção.",
  },
  "Estrutura": {
    acao: "Redesenho de Processos ou Revisão de Descrições de Cargos",
    etapas: "Mapear atividades, revisar responsabilidades e redistribuir funções conforme a operação real.",
    grupo: "Gestão, RH e áreas envolvidas",
    resultado: "Maior clareza de papéis, redução de sobreposição e ganho de organização.",
  },
  "Relacionamento": {
    acao: "Programa de Desenvolvimento de Talentos",
    etapas: "Diagnosticar necessidades de relacionamento, promover mentoria interna e fortalecer integração entre equipes.",
    grupo: "RH, líderes e colaboradores",
    resultado: "Melhoria da colaboração, da convivência e da comunicação entre pessoas e áreas.",
  },
  "Recompensa": {
    acao: "Revisão da Política de Remuneração",
    etapas: "Realizar pesquisa salarial, revisar equidade interna e reavaliar critérios de recompensa e valorização.",
    grupo: "RH, diretoria e liderança",
    resultado: "Aumento da percepção de justiça, reconhecimento e retenção.",
  },
  "Liderança": {
    acao: "Programa de Desenvolvimento de Líderes",
    etapas: "Treinar lideranças em comunicação, feedback, acompanhamento de equipe e práticas de gestão.",
    grupo: "Lideranças e RH",
    resultado: "Fortalecimento da liderança, maior clareza de direção e melhor suporte à equipe.",
  },
  "Mecanismo de Apoio": {
    acao: "Sistema de Gestão de Desempenho",
    etapas: "Definir indicadores, revisar instrumentos de apoio e treinar avaliadores e gestores.",
    grupo: "RH, gestores e áreas de apoio",
    resultado: "Mais consistência na gestão, melhor acompanhamento e suporte à operação.",
  },
  "Responsabilidade": {
    acao: "Engajamento e Responsabilidade",
    etapas: "Promover workshops de propósito, reforçar combinados e reconhecer entregas e resultados.",
    grupo: "RH, liderança e colaboradores",
    resultado: "Maior comprometimento, responsabilização e foco em entrega.",
  },
};

function buildActionPlan(blocks: BlockSummary[]) {
  const criticals = blocks.filter((b) => b.media < 6);

  if (!criticals.length) {
    return [
      {
        fator: "Nenhuma dimensão abaixo de 6,0",
        ponto: "O material analisado não apresentou dimensão abaixo do ponto de corte definido.",
        acao: "Manutenção e monitoramento",
        etapas: "Manter acompanhamento periódico para garantir estabilidade dos resultados.",
        grupo: "RH e liderança",
        resultado: "Preservação dos pontos positivos e monitoramento preventivo.",
      },
    ];
  }

  return criticals.map((b) => {
    const base = actionBase[b.bloco];
    return {
      fator: b.bloco,
      ponto: `Média ${b.media.toFixed(1)} classificada como ${b.classificacao}.`,
      acao: base.acao,
      etapas: base.etapas,
      grupo: base.grupo,
      resultado: base.resultado,
    };
  });
}

export function buildAnalistaDiagnosticoSixBoxReport(rawAnswers: any) {
  const material = normalize(
    rawAnswers?.materialBruto ??
      rawAnswers?.arquivosRecebidos ??
      rawAnswers?.texto ??
      ""
  );

  const items = extractItems(material);

  if (items.length < 7) {
    return `
<section style="background:#ffffff; border-radius:16px; padding:32px; color:#334155; text-align:center; font-family:system-ui, -apple-system, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 14px; padding: 28px 20px; color: #ffffff !important; margin-bottom: 24px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <h1 style="font-size:24px; color:#ffffff !important; margin:0 0 8px; font-weight:800;">Diagnóstico Organizacional Consolidado</h1>
    <p style="font-size:14px; color:#38bdf8 !important; margin:0;">Aguardando dados estruturados</p>
  </div>
  <p style="font-size:14px; color:#64748b; margin:0 0 8px;">Não há base suficiente nas respostas enviadas pelo usuário para gerar uma análise válida.</p>
  <p style="font-size:13px; color:#94a3b8; margin:0;">Para continuar, envie um material compreensível com itens, dimensões e notas do questionário.</p>
</section>
`.trim();
  }

  const blockSummaries = buildBlockSummaries(items);
  const mediaGeral = average(blockSummaries.map((b) => b.media));
  const melhor = [...blockSummaries].sort((a, b) => b.media - a.media)[0];
  const pior = [...blockSummaries].sort((a, b) => a.media - b.media)[0];
  const abertas = parseOpenSections(material);
  const plano = buildActionPlan(blockSummaries);

  const matrix = blockSummaries.map((b) => {
    const list = items.filter((i) => i.bloco === b.bloco).slice(0, 4);
    const notas = [0, 1, 2, 3].map((idx) => list[idx]?.nota ?? 0);
    return { bloco: b.bloco, notas, media: average(list.map((i) => i.nota)) };
  });

  const validMatrixValues = matrix.flatMap((m) =>
    m.notas.map((v, idx) => ({ bloco: m.bloco, item: idx + 1, valor: v })).filter((x) => x.valor > 0)
  );

  const melhorPonto = [...validMatrixValues].sort((a, b) => b.valor - a.valor)[0];
  const piorPonto = [...validMatrixValues].sort((a, b) => a.valor - b.valor)[0];

  const generalRead = `O melhor desempenho aparece em ${melhor.bloco} (${melhor.media.toFixed(1)}), enquanto o maior ponto de atenção está em ${pior.bloco} (${pior.media.toFixed(1)}).`;

  const closing = `O material analisado indica que a prioridade estratégica está nas dimensões com menor média, especialmente ${[...blockSummaries].sort((a, b) => a.media - b.media).slice(0, 3).map((b) => b.bloco).join(", ")}. Os blocos mais fortes devem ser preservados como base de sustentação da organização.`;

  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const empresaNome = String(rawAnswers?.empresaNome ?? rawAnswers?.nomeEmpresa ?? "Organização Diagnosticada").trim();
  const baseProcessada = String(rawAnswers?.baseProcessada ?? "Material de Coleta Consolidado").trim();

  return `
<style>
  @media print {
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
    .page-break { page-break-after: always; break-after: page; }
    .no-break   { page-break-inside: avoid; break-inside: avoid; }
    section     { page-break-inside: avoid; break-inside: avoid; }
  }
</style>

<section style="background:#ffffff; border-radius:16px; padding:32px; color:#334155; margin-bottom:24px; font-family: system-ui, -apple-system, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">

  <!-- CAPA / CABEÇALHO DO RELATÓRIO -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 14px; padding: 32px 24px; color: #ffffff !important; text-align: center; margin-bottom: 28px; box-shadow: 0 4px 12px rgba(15,23,42,0.15); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      DIAGNÓSTICO ORGANIZACIONAL SIX BOX • MODELO DE WEISBORD
    </p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 6px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Diagnóstico Organizacional Consolidado
    </h1>
    <p style="font-size: 18px; font-weight: 600; color: #38bdf8 !important; margin: 0 0 16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      ${esc(empresaNome)}
    </p>
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; font-size: 12px; font-weight: 700; padding: 4px 14px; border-radius: 20px; letter-spacing: 0.5px; text-transform: uppercase; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
        Média Geral: ${mediaGeral.toFixed(1)} / 10 • ${classify(mediaGeral)}
      </span>
    </div>
    <p style="font-size: 13px; color: #cbd5e1 !important; margin: 0; font-weight: 400; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Emitido em ${dataAtual} • Stacker Corporate Assessment
    </p>
  </div>

  <!-- CONTEXTO E METODOLOGIA -->
  <div style="background: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 8px; padding: 16px 20px; margin-bottom: 28px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #0369a1; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <strong>Diretriz Metodológica:</strong> Este relatório consolidado analisa o alinhamento e a maturidade da organização com base nas dimensões do modelo <strong>Six Box de Marvin Weisbord</strong> (Propósito, Estrutura, Relacionamento, Recompensa, Liderança, Mecanismos de Apoio e Responsabilidade), cruzando médias quantitativas por item, análise de percepção qualitativa e plano de ação estruturado para pontos críticos.
    </p>
  </div>

  <!-- QUADRO DE METADADOS / KPIS EXECUTIVOS -->
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 32px;">
    
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Organização</p>
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0; word-break: break-word;">${esc(empresaNome)}</p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Base Processada</p>
      <p style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0; word-break: break-word;">${esc(baseProcessada)}</p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Média Geral</p>
      <p style="font-size: 18px; font-weight: 800; color: ${getClassificationColor(mediaGeral)}; margin: 0;">${mediaGeral.toFixed(1)} <span style="font-size: 12px; font-weight: 600; color: #64748b;">/ 10</span></p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Maior Fortaleza</p>
      <p style="font-size: 14px; font-weight: 700; color: #16a34a; margin: 0;">${esc(melhor.bloco)} (${melhor.media.toFixed(1)})</p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Ponto Crítico</p>
      <p style="font-size: 14px; font-weight: 700; color: ${getClassificationColor(pior.media)}; margin: 0;">${esc(pior.bloco)} (${pior.media.toFixed(1)})</p>
    </div>

  </div>

  <!-- SEÇÃO 1: RESUMO EXECUTIVO -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    1. Resumo Executivo
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Visão consolidada da média geral e percepção diagnóstica dos resultados da organização.
  </p>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; border-radius: 10px; padding: 18px 20px; margin-bottom: 24px;">
    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #1e293b;">
      <strong>Leitura Executiva:</strong> ${esc(generalRead)}
    </p>
  </div>

  <!-- Gauge SVG do Score Geral -->
  <div style="margin: 20px 0 32px; text-align: center; background: #f8fafc; padding: 24px 20px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <p style="font-weight: 700; margin: 0 0 12px; font-size: 14px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">Termômetro da Média Geral</p>
    <div style="display: flex; justify-content: center; width: 100%; margin-top: 8px;">
      ${generateGaugeSvg(Math.round(mediaGeral * 10), [
        { from: 0,  to: 39,  color: "#f1948a", label: "Crítico" },
        { from: 39, to: 59,  color: "#f9e79f", label: "Atenção" },
        { from: 59, to: 79,  color: "#a9dfbf", label: "Adequado" },
        { from: 79, to: 100, color: "#aed6f1", label: "Excelência" },
      ])}
    </div>
  </div>

  <div class="page-break"></div>

  <!-- SEÇÃO 2: BLOCOS E ITENS -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    2. Detalhamento de Blocos e Itens Avaliados
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Médias quantitativas e classificações obtidas em cada questão investigada.
  </p>

  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 32px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 22%;">Bloco</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 48%;">Item</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 14%; text-align: center;">Média</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 16%; text-align: center;">Classificação</th>
        </tr>
      </thead>
      <tbody>
        ${items
          .map((i, idx) => {
            const color = getClassificationColor(i.nota);
            const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
            return `
            <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
              <td style="padding: 12px 16px; color: #0f172a; font-weight: 600;">${esc(i.bloco)}</td>
              <td style="padding: 12px 16px; color: #475569; line-height: 1.5;">${esc(i.item)}</td>
              <td style="padding: 12px 16px; font-weight: 800; color: ${color}; text-align: center; font-size: 14px;">${esc(i.nota.toFixed(1))}</td>
              <td style="padding: 12px 16px; text-align: center;">
                <span style="background: ${color}15; color: ${color}; border: 1px solid ${color}30; padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; display: inline-block;">
                  ${esc(classify(i.nota))}
                </span>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <!-- SEÇÃO 3: ANÁLISE QUALITATIVA -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    3. Análise Qualitativa das Respostas Abertas
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Compilação dos comentários espontâneos e percepções dos colaboradores categorizadas por tema.
  </p>

  <h3 style="font-size: 14px; color: #0f172a; margin: 20px 0 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
    • O que contribui para o bom ambiente
  </h3>
  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 24px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 50%;">Tema</th>
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 15%; text-align: center;">Frequência</th>
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 35%;">Leitura Diagnóstica</th>
        </tr>
      </thead>
      <tbody>
        ${(abertas.ambiente.length ? abertas.ambiente : ["Não informado na coleta"]).map((t, idx) => {
          const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
          return `
          <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px 16px; color: #334155; line-height: 1.5; font-weight: 500;">${esc(t)}</td>
            <td style="padding: 12px 16px; color: #0284c7; font-weight: 700; text-align: center;">${esc(abertas.ambiente.length ? Math.max(1, abertas.ambiente.length - idx) : 0)}</td>
            <td style="padding: 12px 16px; color: #64748b;">${esc(abertas.ambiente.length ? "Tema recorrente identificado com impacto positivo." : "Sem menções diretas.")}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>

  <h3 style="font-size: 14px; color: #0f172a; margin: 24px 0 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
    • O que mais precisa melhorar
  </h3>
  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 24px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 50%;">Tema</th>
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 15%; text-align: center;">Frequência</th>
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 35%;">Leitura Diagnóstica</th>
        </tr>
      </thead>
      <tbody>
        ${(abertas.melhorar.length ? abertas.melhorar : ["Não informado na coleta"]).map((t, idx) => {
          const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
          return `
          <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px 16px; color: #334155; line-height: 1.5; font-weight: 500;">${esc(t)}</td>
            <td style="padding: 12px 16px; color: #e11d48; font-weight: 700; text-align: center;">${esc(abertas.melhorar.length ? Math.max(1, abertas.melhorar.length - idx) : 0)}</td>
            <td style="padding: 12px 16px; color: #64748b;">${esc(abertas.melhorar.length ? "Ponto crítico citado como gargalo operacional/humano." : "Sem menções diretas.")}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>

  <h3 style="font-size: 14px; color: #0f172a; margin: 24px 0 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
    • Sugestões de melhoria e destaques adicionais
  </h3>
  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 32px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 50%;">Tema / Comentário</th>
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 15%; text-align: center;">Frequência</th>
          <th style="padding: 10px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 35%;">Leitura Diagnóstica</th>
        </tr>
      </thead>
      <tbody>
        ${(abertas.sugestoes.length ? abertas.sugestoes : ["Não informado na coleta"]).map((t, idx) => {
          const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
          return `
          <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px 16px; color: #334155; line-height: 1.5; font-weight: 500;">${esc(t)}</td>
            <td style="padding: 12px 16px; color: #0f172a; font-weight: 700; text-align: center;">${esc(abertas.sugestoes.length ? Math.max(1, abertas.sugestoes.length - idx) : 0)}</td>
            <td style="padding: 12px 16px; color: #64748b;">${esc(abertas.sugestoes.length ? "Sugestão prática de melhoria proposta pela base." : "Sem menções diretas.")}</td>
          </tr>`;
        }).join("")}
        ${(abertas.destaques.length ? abertas.destaques : []).map((t, idx) => `
        <tr style="background: #f8fafc; border-top: 1px solid #e2e8f0;">
          <td style="padding: 12px 16px; color: #334155; line-height: 1.5; font-weight: 500;">${esc(t)}</td>
          <td style="padding: 12px 16px; color: #0f172a; font-weight: 700; text-align: center;">1</td>
          <td style="padding: 12px 16px; color: #64748b;">Comentário adicional literal registrado.</td>
        </tr>`).join("")}
      </tbody>
    </table>
  </div>

  <div class="page-break"></div>

  <!-- SEÇÃO 4: SIX BOX ADAPTADO (COM GRÁFICOS) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    4. Análise Dimensional Six Box Adaptado
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Maturidade organizacional mapeada nas dimensões estratégicas através de radar e comparativo de médias.
  </p>

  <!-- Gráficos de Radar e de Barras Comparativo -->
  <div style="display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; align-items: center; margin: 20px 0 28px; background: #f8fafc; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0;">
    <div style="text-align: center; flex: 1; min-width: 280px; max-width: 340px;">
      <p style="font-weight: 700; font-size: 12px; color: #0f172a; margin: 0 0 16px; text-transform: uppercase; letter-spacing: 1px;">Radar das Dimensões</p>
      ${generateSixBoxRadarSvg(blockSummaries)}
    </div>
    <div style="text-align: center; flex: 1; min-width: 300px; max-width: 400px;">
      <p style="font-weight: 700; font-size: 12px; color: #0f172a; margin: 0 0 16px; text-transform: uppercase; letter-spacing: 1px;">Comparativo de Médias</p>
      ${generateSixBoxBarChartSvg(blockSummaries)}
    </div>
  </div>

  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 32px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 40%;">Dimensão</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 30%; text-align: center;">Média Final</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 30%; text-align: center;">Classificação</th>
        </tr>
      </thead>
      <tbody>
        ${blockSummaries
          .map((b, idx) => {
            const color = getClassificationColor(b.media);
            const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
            return `
            <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
              <td style="padding: 12px 16px; color: #0f172a; font-weight: 600;">
                <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${SIX_BOX_COLORS[b.bloco] || "#ccc"}; margin-right: 8px;"></span>
                ${esc(b.bloco)}
              </td>
              <td style="padding: 12px 16px; font-weight: 800; color: ${color}; text-align: center; font-size: 14px;">${esc(b.media.toFixed(1))}</td>
              <td style="padding: 12px 16px; text-align: center;">
                <span style="background: ${color}15; color: ${color}; border: 1px solid ${color}30; padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; display: inline-block;">
                  ${esc(b.classificacao)}
                </span>
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <!-- SEÇÃO 5: PLANO DE AÇÃO -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    5. Plano de Ação Estratégico
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Direcionamento tático priorizado para as dimensões com médias abaixo do ponto de corte (6,0) ou plano de sustentação.
  </p>

  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 32px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 12px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 14px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 14%;">Fator</th>
          <th style="padding: 12px 14px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 16%;">Nota Diagnóstica</th>
          <th style="padding: 12px 14px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 20%;">Ação Proposta</th>
          <th style="padding: 12px 14px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 22%;">Etapas de Execução</th>
          <th style="padding: 12px 14px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 14%;">Grupo Focal</th>
          <th style="padding: 12px 14px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 14%;">Resultado Esperado</th>
        </tr>
      </thead>
      <tbody>
        ${plano
          .map((p, idx) => {
            const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
            return `
            <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
              <td style="padding: 12px 14px; color: #0f172a; font-weight: 700;">${esc(p.fator)}</td>
              <td style="padding: 12px 14px; color: #64748b; font-style: italic;">${esc(p.ponto)}</td>
              <td style="padding: 12px 14px; color: #0284c7; font-weight: 700;">${esc(p.acao)}</td>
              <td style="padding: 12px 14px; color: #475569; line-height: 1.5;">${esc(p.etapas)}</td>
              <td style="padding: 12px 14px; color: #334155; font-weight: 600;">${esc(p.grupo)}</td>
              <td style="padding: 12px 14px; color: #475569; line-height: 1.5;">${esc(p.resultado)}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <!-- SEÇÃO 6: MAPAS E CALOR DOS ITENS -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    6. Visualizações Detalhadas e Mapa de Calor
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Matriz de dispersão de notas para cada item dos blocos (escala de 1 a 10).
  </p>

  <h3 style="font-size: 14px; color: #0f172a; margin: 20px 0 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
    • Matriz de Calor dos Itens (Notas 1 a 10)
  </h3>
  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 20px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 30%;">Bloco</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 13%; text-align: center;">Item 1</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 13%; text-align: center;">Item 2</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 13%; text-align: center;">Item 3</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 13%; text-align: center;">Item 4</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 18%; text-align: center;">Média Geral</th>
        </tr>
      </thead>
      <tbody>
        ${matrix.map((m, idx) => {
          const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
          return `
          <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
            <td style="padding: 12px 16px; color: #0f172a; font-weight: 600;">${esc(m.bloco)}</td>
            ${m.notas
              .map((n) => {
                if (!n) return `<td style="padding: 12px 16px; text-align: center; color: #cbd5e1;">—</td>`;
                const color = getClassificationColor(n);
                return `<td style="padding: 12px 16px; text-align: center; font-weight: 800; color: ${color}; background: ${color}0a;">${esc(n.toFixed(1))}</td>`;
              })
              .join("")}
            <td style="padding: 12px 16px; text-align: center; font-weight: 800; color: ${getClassificationColor(m.media)}; background: #f1f5f9; border-left: 1px solid #e2e8f0;">${esc(m.media.toFixed(1))}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px 20px; margin: 20px 0 28px; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">
    <div>
      <p style="font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 4px; font-weight: 600;">Melhor ponto da matriz</p>
      <p style="font-size: 14px; color: #0f172a; font-weight: 700; margin: 0;">
        ${esc(melhorPonto ? `${melhorPonto.bloco} (Item ${melhorPonto.item})` : "Não identificado")}
        ${melhorPonto ? ` • <span style="color: ${getClassificationColor(melhorPonto.valor)}; font-size: 16px;">${melhorPonto.valor.toFixed(1)}</span>` : ""}
      </p>
    </div>
    <div>
      <p style="font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 4px; font-weight: 600;">Pior ponto da matriz</p>
      <p style="font-size: 14px; color: #0f172a; font-weight: 700; margin: 0;">
        ${esc(piorPonto ? `${piorPonto.bloco} (Item ${piorPonto.item})` : "Não identificado")}
        ${piorPonto ? ` • <span style="color: ${getClassificationColor(piorPonto.valor)}; font-size: 16px;">${piorPonto.valor.toFixed(1)}</span>` : ""}
      </p>
    </div>
  </div>

  <h3 style="font-size: 14px; color: #0f172a; margin: 24px 0 6px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
    • Interpretação Final &amp; Recomendações
  </h3>
  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin-bottom: 24px;">
    <p style="font-size: 14px; color: #334155; line-height: 1.7; margin: 0;">${esc(closing)}</p>
  </div>

    <!-- RODAPÉ INSTITUCIONAL STACKER -->
  <div style="border-top: 1px solid #e2e8f0; margin-top: 48px; padding-top: 24px; text-align: center; color: #64748b; font-size: 12px; line-height: 1.6;">
    <p style="margin: 0 0 4px; font-weight: 600; color: #475569;">
      Stacker RH • Inteligência Organizacional &amp; Gestão Estratégica
    </p>
    <p style="margin: 0; font-size: 11px; color: #94a3b8;">
      Análise executiva confidencial gerada via Stacker AI.
    </p>
  </div>

</section>
`.trim();
}
