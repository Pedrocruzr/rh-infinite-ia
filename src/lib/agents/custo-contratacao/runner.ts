type Session = Record<string, any>;

function brl(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function esc(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

// ─── SVG CHARTS (Base visual DISC / Big Five adaptado para métricas de CpH) ──────

function generateCphGaugeSvg(cph: number, setor: string): string {
  let z1 = 1000;
  let z2 = 2000;
  let z3 = 3000;
  const sLower = setor.toLowerCase();
  if (sLower.includes("varejo")) {
    z1 = 1000;
    z2 = 2000;
    z3 = 3000;
  } else if (sLower.includes("tec") || sLower.includes("ti") || sLower.includes("soft")) {
    z1 = 2000;
    z2 = 4000;
    z3 = 6000;
  } else {
    z1 = 1500;
    z2 = 3000;
    z3 = 5000;
  }

  const W = 620, H = 114;
  const bx = 16, bw = 588, bh = 42, by = 54;
  const segW = bw / 4;

  let activeIndex = 0;
  if (cph < z1) {
    activeIndex = 0;
  } else if (cph <= z2) {
    activeIndex = 1;
  } else if (cph <= z3) {
    activeIndex = 2;
  } else {
    activeIndex = 3;
  }

  const pinX = bx + activeIndex * segW + segW / 2;

  const phases = [
    {
      x: bx,
      w: segW,
      color: "#0ea5e9", // Sky / Azul Ciano
      title: "Abaixo da média",
      range: `Até ${brl(z1)}`,
      isActive: activeIndex === 0,
    },
    {
      x: bx + segW,
      w: segW,
      color: "#10b981", // Esmeralda / Verde
      title: "Operação Enxuta",
      range: `${brl(z1)} a ${brl(z2)}`,
      isActive: activeIndex === 1,
    },
    {
      x: bx + 2 * segW,
      w: segW,
      color: "#3b82f6", // Royal blue
      title: "Média de mercado",
      range: `${brl(z2)} a ${brl(z3)}`,
      isActive: activeIndex === 2,
    },
    {
      x: bx + 3 * segW,
      w: segW,
      color: "#f59e0b", // Âmbar / Laranja
      title: "Atenção",
      range: `> ${brl(z3)}`,
      isActive: activeIndex === 3,
    },
  ];

  const segBgs = phases
    .map(
      (z) =>
        `<rect x="${z.x.toFixed(1)}" y="${by}" width="${z.w.toFixed(1)}" height="${bh}" fill="${z.color}" opacity="${z.isActive ? "1" : "0.78"}"/>`
    )
    .join("");

  const separators = [1, 2, 3]
    .map(
      (i) =>
        `<line x1="${(bx + i * segW).toFixed(1)}" y1="${by}" x2="${(bx + i * segW).toFixed(1)}" y2="${by + bh}" stroke="#ffffff" stroke-width="2" opacity="0.6"/>`
    )
    .join("");

  const labels = phases
    .map((z) => {
      const cx = (z.x + z.w / 2).toFixed(1);
      return `
      <text x="${cx}" y="${by + 17}" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif">${z.title}</text>
      <text x="${cx}" y="${by + 32}" font-size="9.5" font-weight="600" fill="rgba(255,255,255,0.92)" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif">${z.range}</text>
    `;
    })
    .join("");

  const badgeW = 230;
  const badgeH = 28;
  const badgeX = Math.max(bx, Math.min(bx + bw - badgeW, pinX - badgeW / 2));

  // O indicador flutua ACIMA da barra sem cobrir nenhuma nomenclatura
  const topIndicator = `
    <g>
      <rect x="${badgeX.toFixed(1)}" y="8" width="${badgeW}" height="${badgeH}" rx="14" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="${(badgeX + badgeW / 2).toFixed(1)}" y="26" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif">
        <tspan fill="#38bdf8">● CpH: ${brl(cph)}</tspan> • ${phases[activeIndex].title}
      </text>
      <!-- Seta indicadora apontando para o centro da fase sem cobrir a barra -->
      <path d="M ${(pinX - 7).toFixed(1)} 36 L ${(pinX + 7).toFixed(1)} 36 L ${pinX.toFixed(1)} 46 Z" fill="#0f172a"/>
    </g>
  `;

  const activeHighlight = `
    <rect x="${phases[activeIndex].x.toFixed(1)}" y="${by}" width="${segW.toFixed(1)}" height="${bh}" fill="none" stroke="#0f172a" stroke-width="3" opacity="0.35"/>
  `;

  const border = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="#cbd5e1" stroke-width="1.5" rx="8"/>`;

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin:0 auto;max-width:620px;height:auto;" xmlns="http://www.w3.org/2000/svg">
    <clipPath id="gauge-clip-4phases">
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/>
    </clipPath>
    <g clip-path="url(#gauge-clip-4phases)">
      ${segBgs}
      ${separators}
      ${labels}
      ${activeHighlight}
    </g>
    ${border}
    ${topIndicator}
  </svg>`;
}

function generateDistributionBarSvg(totalInterno: number, totalExterno: number): string {
  const total = totalInterno + totalExterno;
  const pInt = total > 0 ? (totalInterno / total) * 100 : 50;
  const pExt = total > 0 ? (totalExterno / total) * 100 : 50;

  const W = 480, H = 48, bx = 8, bw = 464, bh = 22, by = 6;
  const wInt = Math.max(0, (pInt / 100) * bw);
  const wExt = Math.max(0, (pExt / 100) * bw);

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin:0 auto;max-width:480px;height:auto;" xmlns="http://www.w3.org/2000/svg">
    <clipPath id="dist-bar-clip">
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6"/>
    </clipPath>
    <g clip-path="url(#dist-bar-clip)">
      <rect x="${bx}" y="${by}" width="${wInt.toFixed(1)}" height="${bh}" fill="#2563eb"/>
      <rect x="${(bx + wInt).toFixed(1)}" y="${by}" width="${wExt.toFixed(1)}" height="${bh}" fill="#8b5cf6"/>
    </g>
    ${wInt > 40 ? `<text x="${(bx + wInt / 2).toFixed(1)}" y="${by + bh / 2 + 4}" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle">${pInt.toFixed(1)}%</text>` : ""}
    ${wExt > 40 ? `<text x="${(bx + wInt + wExt / 2).toFixed(1)}" y="${by + bh / 2 + 4}" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle">${pExt.toFixed(1)}%</text>` : ""}
    <text x="${bx}" y="${by + bh + 14}" font-size="10" font-weight="600" fill="#2563eb">Custos Internos (${pInt.toFixed(1)}%)</text>
    <text x="${bx + bw}" y="${by + bh + 14}" font-size="10" font-weight="600" fill="#8b5cf6" text-anchor="end">Custos Externos (${pExt.toFixed(1)}%)</text>
  </svg>`;
}

function generateCostBarsSvg(
  items: Array<{ name: string; value: number; total: number }>,
  barColor: string
): string {
  const bh = 22, gap = 12, lw = 150, maxBw = 180, W = 460;
  const H = items.length * (bh + gap) + gap;
  const parts = items.map((item, i) => {
    const y = gap + i * (bh + gap);
    const pct = item.total > 0 ? (item.value / item.total) * 100 : 0;
    const bw = Math.max(item.value > 0 ? 6 : 0, Math.round((pct / 100) * maxBw));
    return (
      `<text x="0" y="${y + bh / 2 + 4}" font-size="11" font-weight="600" fill="#334155">${esc(item.name)}</text>` +
      `<rect x="${lw}" y="${y}" width="${maxBw}" height="${bh}" rx="4" fill="#f1f5f9"/>` +
      `<rect x="${lw}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="${barColor}" opacity="0.9"/>` +
      `<text x="${lw + maxBw + 10}" y="${y + bh / 2 + 4}" font-size="11" font-weight="700" fill="#0f172a">${brl(item.value)} <tspan font-size="10" fill="#64748b" font-weight="500">(${pct.toFixed(0)}%)</tspan></text>`
    );
  }).join("");
  return `<svg viewBox="0 0 ${W + 50} ${H}" width="100%" style="display:block;max-width:510px;height:auto;" xmlns="http://www.w3.org/2000/svg">${parts}</svg>`;
}

// ─── GERADOR PRINCIPAL ─────────────────────────────────────────────────────────

export function buildCustoContratacaoReport(rawAnswers: Session) {
  const periodo = String(rawAnswers.periodo ?? "Não informado");
  const setor = String(rawAnswers.setor ?? "Geral");
  const contratacoes = Number(rawAnswers.contratacoes ?? 0);

  const salariosRh = Number(rawAnswers.salariosRh ?? 0);
  const encargosRh = Number(rawAnswers.encargosRh ?? 0);
  const beneficiosRh = Number(rawAnswers.beneficiosRh ?? 0);
  const tempoRh = Number(rawAnswers.tempoRh ?? 0);

  const custoHoraGestores = Number(rawAnswers.custoHoraGestores ?? 0);
  const horasGestores = Number(rawAnswers.horasGestores ?? 0);

  const infraestrutura = Number(rawAnswers.infraestrutura ?? 0);
  const tempoInfra = Number(rawAnswers.tempoInfra ?? 0);

  const onboardingDiretoUnit = Number(rawAnswers.onboardingDireto ?? 0);
  const custoHoraNovo = Number(rawAnswers.custoHoraNovo ?? 0);
  const horasOnboarding = Number(rawAnswers.horasOnboarding ?? 0);

  const anuncios = Number(rawAnswers.anuncios ?? 0);
  const agencias = Number(rawAnswers.agencias ?? 0);
  const ferramentas = Number(rawAnswers.ferramentas ?? 0);
  const testes = Number(rawAnswers.testes ?? 0);
  const relocacao = Number(rawAnswers.relocacao ?? 0);

  const custoEquipeRhTotal = salariosRh * (1 + encargosRh / 100) + beneficiosRh;
  const custoEquipeRhProporcional = custoEquipeRhTotal * (tempoRh / 100);
  const custoGestores = custoHoraGestores * horasGestores;
  const custoInfra = infraestrutura * (tempoInfra / 100);
  const onboardingDiretoTotal = onboardingDiretoUnit * contratacoes;
  const onboardingIndiretoUnit = custoHoraNovo * horasOnboarding;
  const onboardingIndiretoTotal = onboardingIndiretoUnit * contratacoes;
  const totalOnboarding = onboardingDiretoTotal + onboardingIndiretoTotal;

  const totalInterno =
    custoEquipeRhProporcional +
    custoGestores +
    custoInfra +
    onboardingDiretoTotal +
    onboardingIndiretoTotal;

  const totalExterno = anuncios + agencias + ferramentas + testes + relocacao;
  const totalGeral = totalInterno + totalExterno;
  const cph = contratacoes > 0 ? totalGeral / contratacoes : 0;

  const sLower = setor.toLowerCase();
  const benchmarkText =
    sLower.includes("varejo")
      ? "R$ 1.000 a R$ 3.000 por contratação"
      : sLower.includes("tec") || sLower.includes("ti") || sLower.includes("soft")
      ? "R$ 3.000 a R$ 6.000 por contratação"
      : "R$ 2.000 a R$ 5.000 por contratação (média geral de mercado)";

  const leituraBenchmark =
    sLower.includes("varejo") && cph >= 1000 && cph <= 3000
      ? "dentro da média e bem controlado"
      : sLower.includes("varejo") && cph < 1000
      ? "abaixo da média, com operação extremamente enxuta"
      : sLower.includes("varejo") && cph > 3000
      ? "acima da média do setor, exigindo revisão de eficiência"
      : cph > 0 && cph <= 3000
      ? "operação enxuta e dentro das melhores práticas de mercado"
      : cph <= 6000
      ? "dentro da média esperada para o segmento"
      : "acima da média de mercado, exigindo revisão de eficiência e processos";

  const internaPct = totalGeral > 0 ? round2((totalInterno / totalGeral) * 100) : 0;
  const externaPct = totalGeral > 0 ? round2((totalExterno / totalGeral) * 100) : 0;
  const rhPct = totalGeral > 0 ? round2((custoEquipeRhProporcional / totalGeral) * 100) : 0;

  const isEnxuto = cph > 0 && cph <= 3500;
  const classificacaoFinal = isEnxuto
    ? "Operação Enxuta e Eficiente"
    : cph <= 6000
    ? "Operação Balanceada"
    : "Operação com Oportunidade de Otimização";

  const badgeBg = isEnxuto ? "#ecfdf5" : cph <= 6000 ? "#eff6ff" : "#fffbeb";
  const badgeBorder = isEnxuto ? "#a7f3d0" : cph <= 6000 ? "#bfdbfe" : "#fde68a";
  const badgeColor = isEnxuto ? "#065f46" : cph <= 6000 ? "#1e40af" : "#92400e";

  const now = new Date();
  const dateStr = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  // Itens para barras SVG
  const internalItems = [
    { name: "Equipe RH (Dedicada)", value: custoEquipeRhProporcional, total: totalInterno },
    { name: "Gestores em Entrevistas", value: custoGestores, total: totalInterno },
    { name: "Onboarding & Integração", value: totalOnboarding, total: totalInterno },
    { name: "Infraestrutura Proporcional", value: custoInfra, total: totalInterno },
  ];

  const externalItems = [
    { name: "Anúncios & Divulgação", value: anuncios, total: totalExterno },
    { name: "Agências & Headhunters", value: agencias, total: totalExterno },
    { name: "Ferramentas & ATS", value: ferramentas, total: totalExterno },
    { name: "Testes & Avaliações", value: testes, total: totalExterno },
    { name: "Relocação de Talentos", value: relocacao, total: totalExterno },
  ];

  const gaugeSvg = generateCphGaugeSvg(cph, setor);
  const distBarSvg = generateDistributionBarSvg(totalInterno, totalExterno);
  const internalBarsSvg = generateCostBarsSvg(internalItems, "#2563eb");
  const externalBarsSvg = generateCostBarsSvg(externalItems, "#8b5cf6");

  return `
<style>
  @media print {
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
  }
</style>

<section style="background:#ffffff; border-radius:16px; padding:32px; color:#334155; margin-bottom:24px; font-family: system-ui, -apple-system, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">

  <!-- CAPA / CABEÇALHO DO RELATÓRIO -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 14px; padding: 32px 24px; color: #ffffff !important; text-align: center; margin-bottom: 28px; box-shadow: 0 4px 12px rgba(15,23,42,0.15); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Stacker Financeiro • Auditoria de Aquisição de Talentos</p>
    <h1 style="font-size: 28px; font-weight: 700; margin: 0 0 8px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Relatório Executivo de Custo por Contratação (CpH)</h1>
    <p style="font-size: 14px; color: #cbd5e1 !important; margin: 0 0 18px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Segmento: ${esc(setor)} • Período: ${esc(periodo)} • Emitido em ${dateStr}</p>
    <div style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; padding: 8px 24px; border-radius: 20px; font-size: 13px; font-weight: 700; box-shadow: 0 2px 6px rgba(0,0,0,0.2); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Diagnóstico: ${esc(classificacaoFinal)}
    </div>
  </div>

  <!-- AVISO DE GOVERNANÇA / DIRETRIZ METODOLÓGICA -->
  <div style="background: #f0f9ff !important; border: 1px solid #bae6fd; border-left: 4px solid #0284c7; border-radius: 12px; padding: 14px 18px; margin-bottom: 28px; color: #0369a1; font-size: 13px; line-height: 1.6; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <strong>Diretriz Metodológica:</strong> Este relatório consolida a auditoria financeira de atração e seleção com base nas diretrizes internacionais de governança de capital humano (padrão ISO 30414 e métrica oficial de Cost-per-Hire da SHRM). Os valores apurados correlacionam custos diretos de atração, horas técnicas dedicadas pela liderança, despesas de integração (onboarding) e investimentos externos para apoiar o planejamento orçamentário e a eficiência operacional da organização.
  </div>

  <!-- METADADOS E PARÂMETROS DE APLICAÇÃO -->
  <div style="background:#f8fafc !important; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:32px; display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <div>
      <p style="font-size:11px; text-transform:uppercase; color:#64748b !important; margin:0 0 4px; font-weight:600;">Período Analisado</p>
      <p style="font-size:14px; font-weight:700; color:#0f172a !important; margin:0;">${esc(periodo)}</p>
    </div>
    <div>
      <p style="font-size:11px; text-transform:uppercase; color:#64748b !important; margin:0 0 4px; font-weight:600;">Setor / Segmento</p>
      <p style="font-size:14px; font-weight:700; color:#0f172a !important; margin:0;">${esc(setor)}</p>
    </div>
    <div>
      <p style="font-size:11px; text-transform:uppercase; color:#64748b !important; margin:0 0 4px; font-weight:600;">Vagas Concluídas</p>
      <p style="font-size:14px; font-weight:700; color:#0f172a !important; margin:0;">${contratacoes} ${contratacoes === 1 ? "vaga" : "vagas"}</p>
    </div>
    <div>
      <p style="font-size:11px; text-transform:uppercase; color:#64748b !important; margin:0 0 4px; font-weight:600;">Custo Total Investido</p>
      <p style="font-size:14px; font-weight:700; color:#0f172a !important; margin:0;">${brl(totalGeral)}</p>
    </div>
    <div style="background:#eff6ff !important; border:1px solid #bfdbfe; border-radius:8px; padding:8px 12px;">
      <p style="font-size:11px; text-transform:uppercase; color:#1e40af !important; margin:0 0 4px; font-weight:700;">Custo Médio por Vaga (CpH)</p>
      <p style="font-size:15px; font-weight:800; color:#1d4ed8 !important; margin:0;">${brl(cph)}</p>
    </div>
  </div>

  <!-- SEÇÃO 1: INDICADOR DE EFICIÊNCIA VS BENCHMARK -->
  <div style="border:1px solid #e2e8f0; border-radius:14px; padding:24px; margin-bottom:28px; background:#ffffff;">
    <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; border-bottom:2px solid #0284c7; padding-bottom:12px; margin-bottom:18px;">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#0284c7;"></span>
        <h2 style="font-size:17px; font-weight:700; color:#0f172a; margin:0;">1. Indicador de Eficiência do CpH vs Benchmark</h2>
      </div>
      <span style="background:#eff6ff; color:#1e40af; border:1px solid #bfdbfe; padding:4px 12px; border-radius:12px; font-size:11px; font-weight:700;">
        Benchmark ${esc(setor)}: ${esc(benchmarkText)}
      </span>
    </div>
    <p style="font-size:13px; line-height:1.6; color:#475569; margin:0 0 20px;">
      O indicador abaixo compara o <strong>Custo Médio por Contratação (CpH)</strong> da organização frente aos parâmetros consolidados de mercado para o segmento. O resultado atual posiciona a operação como <strong>${esc(leituraBenchmark)}</strong>.
    </p>
    <div style="display:flex; justify-content:center; padding:10px 0 16px;">
      ${gaugeSvg}
    </div>
  </div>

  <!-- SEÇÃO 2: DISTRIBUIÇÃO ESTRATÉGICA DE CUSTOS -->
  <div style="border:1px solid #e2e8f0; border-radius:14px; padding:24px; margin-bottom:28px; background:#ffffff;">
    <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; border-bottom:2px solid #4f46e5; padding-bottom:12px; margin-bottom:18px;">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#4f46e5;"></span>
        <h2 style="font-size:17px; font-weight:700; color:#0f172a; margin:0;">2. Distribuição Estratégica: Custos Internos vs Externos</h2>
      </div>
      <span style="background:#e0e7ff; color:#3730a3; border:1px solid #c7d2fe; padding:4px 12px; border-radius:12px; font-size:11px; font-weight:700;">
        ${internaPct}% Interno • ${externaPct}% Externo
      </span>
    </div>
    <p style="font-size:13px; line-height:1.6; color:#475569; margin:0 0 18px;">
      A proporção entre despesas internas (mão de obra de RH, entrevistas de gestores, integração e infraestrutura) e custos externos (mídia, agências, testes e softwares) reflete o grau de internalização e maturidade do processo seletivo.
    </p>
    <div style="display:flex; justify-content:center; padding:12px 0 20px;">
      ${distBarSvg}
    </div>

    <!-- CARDS DE VISÃO GERAL INTERNO E EXTERNO -->
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px; margin-top:12px;">
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #2563eb; border-radius:12px; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <span style="font-size:11px; font-weight:700; color:#2563eb; text-transform:uppercase; letter-spacing:0.5px;">Custos Internos</span>
          <span style="font-size:12px; font-weight:700; color:#1e40af; background:#dbeafe; padding:2px 8px; border-radius:10px;">${internaPct}%</span>
        </div>
        <p style="font-size:22px; font-weight:800; color:#0f172a; margin:4px 0 2px;">${brl(totalInterno)}</p>
        <p style="font-size:11px; color:#64748b; margin:0;">Dedicação da equipe de RH, horas técnicas de líderes, onboarding e infraestrutura.</p>
      </div>

      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #8b5cf6; border-radius:12px; padding:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <span style="font-size:11px; font-weight:700; color:#8b5cf6; text-transform:uppercase; letter-spacing:0.5px;">Custos Externos</span>
          <span style="font-size:12px; font-weight:700; color:#5b21b6; background:#ede9fe; padding:2px 8px; border-radius:10px;">${externaPct}%</span>
        </div>
        <p style="font-size:22px; font-weight:800; color:#0f172a; margin:4px 0 2px;">${brl(totalExterno)}</p>
        <p style="font-size:11px; color:#64748b; margin:0;">Anúncios/job boards, agências de hunting, softwares/ATS, avaliações e relocação.</p>
      </div>
    </div>
  </div>

  <!-- SEÇÃO 3: DETALHAMENTO EM GRÁFICOS DE BARRAS -->
  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:20px; margin-bottom:28px;">
    <!-- Custos Internos Bars -->
    <div style="border:1px solid #e2e8f0; border-radius:14px; padding:22px; background:#ffffff;">
      <div style="display:flex; align-items:center; gap:8px; border-bottom:2px solid #2563eb; padding-bottom:8px; margin-bottom:18px;">
        <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#2563eb;"></span>
        <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0;">Breakdown: Custos Internos</h3>
      </div>
      <div>
        ${internalBarsSvg}
      </div>
    </div>

    <!-- Custos Externos Bars -->
    <div style="border:1px solid #e2e8f0; border-radius:14px; padding:22px; background:#ffffff;">
      <div style="display:flex; align-items:center; gap:8px; border-bottom:2px solid #8b5cf6; padding-bottom:8px; margin-bottom:18px;">
        <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:#8b5cf6;"></span>
        <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0;">Breakdown: Custos Externos</h3>
      </div>
      <div>
        ${externalBarsSvg}
      </div>
    </div>
  </div>

  <!-- SEÇÃO 4: TABELA ANALÍTICA DETALHADA -->
  <div style="border:1px solid #e2e8f0; border-radius:14px; padding:24px; margin-bottom:28px; background:#ffffff;">
    <div style="display:flex; align-items:center; gap:8px; border-bottom:2px solid #0f172a; padding-bottom:10px; margin-bottom:16px;">
      <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#0f172a;"></span>
      <h2 style="color:#0f172a; margin:0; font-size:17px; font-weight:700;">3. Composição Analítica do Investimento (DRE Recrutamento)</h2>
    </div>

    <div style="overflow-x:auto;">
      <table style="width:100%; border-collapse:collapse; font-size:13px; text-align:left;">
        <thead>
          <tr style="background:#f8fafc; border-bottom:2px solid #cbd5e1;">
            <th style="padding:10px 14px; font-weight:700; color:#475569;">Centro de Custo</th>
            <th style="padding:10px 14px; font-weight:700; color:#475569;">Fórmula / Premissas Aplicadas</th>
            <th style="padding:10px 14px; font-weight:700; color:#475569; text-align:right;">Subtotal</th>
            <th style="padding:10px 14px; font-weight:700; color:#475569; text-align:right;">% Geral</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Equipe de Recrutamento (RH)</td>
            <td style="padding:11px 14px; color:#64748b;">${brl(custoEquipeRhTotal)} total × ${tempoRh}% de dedicação</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(custoEquipeRhProporcional)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((custoEquipeRhProporcional / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9; background:#f8fafc;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Horas de Liderança em Entrevistas</td>
            <td style="padding:11px 14px; color:#64748b;">${brl(custoHoraGestores)}/h × ${horasGestores} horas alocadas</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(custoGestores)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((custoGestores / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Onboarding (Direto + Indireto)</td>
            <td style="padding:11px 14px; color:#64748b;">(${brl(onboardingDiretoUnit)} + ${brl(onboardingIndiretoUnit)}) × ${contratacoes} vagas</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(totalOnboarding)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((totalOnboarding / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9; background:#f8fafc;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Infraestrutura &amp; Operação</td>
            <td style="padding:11px 14px; color:#64748b;">${brl(infraestrutura)} × ${tempoInfra}% proporcional</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(custoInfra)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((custoInfra / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Divulgação, Anúncios &amp; Vagas</td>
            <td style="padding:11px 14px; color:#64748b;">Campanhas pagas, redes profissionais e job boards</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(anuncios)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((anuncios / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9; background:#f8fafc;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Agências &amp; Consultorias Externas</td>
            <td style="padding:11px 14px; color:#64748b;">Honorários de headhunting especializado</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(agencias)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((agencias / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Software, ATS &amp; Testes</td>
            <td style="padding:11px 14px; color:#64748b;">Licenças de software (${brl(ferramentas)}) + Testes (${brl(testes)})</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(ferramentas + testes)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? (((ferramentas + testes) / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9; background:#f8fafc;">
            <td style="padding:11px 14px; font-weight:600; color:#0f172a;">Relocação &amp; Logística</td>
            <td style="padding:11px 14px; color:#64748b;">Auxílio mudança e passagens para novos talentos</td>
            <td style="padding:11px 14px; text-align:right; font-weight:700; color:#0f172a;">${brl(relocacao)}</td>
            <td style="padding:11px 14px; text-align:right; color:#64748b;">${totalGeral > 0 ? ((relocacao / totalGeral) * 100).toFixed(1) : 0}%</td>
          </tr>
        </tbody>
        <tfoot>
          <tr style="background:#f1f5f9; font-weight:800; border-top:2px solid #cbd5e1;">
            <td colspan="2" style="padding:12px 14px; color:#0f172a; font-size:14px;">TOTAL GERAL DO PROCESSO</td>
            <td style="padding:12px 14px; text-align:right; color:#0f172a; font-size:15px;">${brl(totalGeral)}</td>
            <td style="padding:12px 14px; text-align:right; color:#0f172a; font-size:14px;">100%</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>

  <!-- SEÇÃO 5: DIAGNÓSTICO ESTRATÉGICO & PONTOS DE ATENÇÃO -->
  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:28px;">
    <!-- Pontos Fortes -->
    <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-left:4px solid #10b981; border-radius:12px; padding:20px;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#10b981;"></span>
        <h3 style="color:#065f46; margin:0; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">Eficiências Identificadas</h3>
      </div>
      <ul style="margin:0; padding-left:18px; font-size:13px; line-height:1.6; color:#166534;">
        <li>${totalExterno === 0 ? "Processo altamente enxuto, sem dispersão de verba com fornecedores externos." : "Investimento externo bem direcionado para ganho de tração e agilidade."}</li>
        <li>${totalExterno <= totalInterno ? "Forte aproveitamento da capacidade interna do time de atração." : "Uso estratégico de parceiros especializados para posições de alta complexidade."}</li>
        <li>${cph > 0 && cph <= 3000 ? "Custo Médio por Contratação (CpH) altamente competitivo frente ao mercado." : "Processo mapeado com rastreabilidade completa em cada centro de custo."}</li>
      </ul>
    </div>

    <!-- Pontos de Atenção -->
    <div style="background:#fffbeb; border:1px solid #fde68a; border-left:4px solid #f59e0b; border-radius:12px; padding:20px;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#f59e0b;"></span>
        <h3 style="color:#92400e; margin:0; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">Pontos de Atenção &amp; Oportunidades</h3>
      </div>
      <ul style="margin:0; padding-left:18px; font-size:13px; line-height:1.6; color:#854d0e;">
        <li>${ferramentas === 0 ? "Ausência de ATS/software pode limitar escala e gerar gargalo operacional manual." : "O investimento em ATS deve ser acompanhado contra ganhos de agilidade e conversão."}</li>
        <li>${anuncios === 0 ? "Zero investimento em mídia pode restringir alcance de candidatos passivos qualificados." : "Monitorar ROI de anúncios para garantir que não haja desperdício de verba."}</li>
        <li>A equipe de RH representa <strong>${esc(rhPct)}%</strong> do custo total do ciclo.</li>
      </ul>
    </div>
  </div>

  <!-- SEÇÃO 6: RECOMENDAÇÕES PRÁTICAS DE OTIMIZAÇÃO -->
  <div style="border:1px solid #e2e8f0; border-radius:14px; padding:24px; margin-bottom:28px; background:#f8fafc;">
    <div style="display:flex; align-items:center; gap:8px; border-bottom:2px solid #0284c7; padding-bottom:10px; margin-bottom:18px;">
      <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#0284c7;"></span>
      <h2 style="color:#0f172a; margin:0; font-size:17px; font-weight:700;">4. Recomendações Táticas para Otimização de CpH</h2>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:16px;">
      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px;">
        <p style="font-weight:700; color:#0284c7; font-size:13px; margin:0 0 6px;">1. Programa de Indicação Interna (Referral)</p>
        <p style="font-size:12px; color:#475569; line-height:1.5; margin:0;">Indicações de colaboradores costumam reduzir o CpH em até 40%, diminuem o tempo de vaga aberta e elevam a retenção pós-onboarding.</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px;">
        <p style="font-weight:700; color:#0284c7; font-size:13px; margin:0 0 6px;">2. Automação de Triagem &amp; IA</p>
        <p style="font-size:12px; color:#475569; line-height:1.5; margin:0;">Como o RH representa ${esc(rhPct)}% do custo, automatizar triagem e entrevistas iniciais libera tempo operacional dos analistas para negociação e fechamento.</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px;">
        <p style="font-weight:700; color:#0284c7; font-size:13px; margin:0 0 6px;">3. Redução do Tempo de Gestores</p>
        <p style="font-size:12px; color:#475569; line-height:1.5; margin:0;">Padronizar roteiros e critérios de avaliação com os gestores para diminuir o número de rodadas de entrevistas e o custo hora de liderança (${brl(custoGestores)}).</p>
      </div>

      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px;">
        <p style="font-weight:700; color:#0284c7; font-size:13px; margin:0 0 6px;">4. Estruturação do Onboarding</p>
        <p style="font-size:12px; color:#475569; line-height:1.5; margin:0;">Garantir materiais assíncronos de integração para acelerar o time-to-productivity dos novos contratados e proteger o investimento inicial de ${brl(totalOnboarding)}.</p>
      </div>
    </div>
  </div>

  <!-- CONCLUSÃO EXECUTIVA -->
  <div style="background:#f8fafc; border-left:4px solid #0f172a; border-radius:10px; padding:18px 22px; margin-bottom:28px;">
    <p style="font-weight:700; color:#0f172a; font-size:14px; margin:0 0 6px;">Conclusão do Diagnóstico</p>
    <p style="font-size:13px; color:#475569; line-height:1.6; margin:0;">
      A operação fechou o período com <strong>${contratacoes} contratações</strong> e Custo Médio por Vaga de <strong>${brl(cph)}</strong>. O equilíbrio entre despesas internas (${internaPct}%) e externas (${externaPct}%) evidencia uma gestão financeira ${isEnxuto ? "bastante disciplinada e enxuta" : "com oportunidades claras de ganho de eficiência operacional"}. O direcionamento estratégico para os próximos ciclos orçamentários é sustentar a previsibilidade de custos enquanto se escala a velocidade de atração e a aderência técnica dos talentos selecionados.
    </p>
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
