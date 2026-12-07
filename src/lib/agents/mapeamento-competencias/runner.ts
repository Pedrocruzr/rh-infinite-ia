import type { MapeamentoSession } from "./flow";

function escapeHtml(value: string) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeSentence(value: string): string {
  let text = String(value ?? "").trim();

  text = text
    .replace(/\s+/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s+\./g, ".")
    .replace(/\s+:/g, ":")
    .replace(/\s+;/g, ";")
    .replace(/\s+\)/g, ")")
    .replace(/\(\s+/g, "(")
    .trim();

  if (!text) return "";
  text = text.charAt(0).toUpperCase() + text.slice(1);

  if (!/[.!?]$/.test(text)) {
    text += ".";
  }

  return text;
}

function normalizeItem(value: string): string {
  return normalizeSentence(value).replace(/[.!?]$/, "");
}

function splitList(text?: string) {
  return String(text ?? "")
    .split(/\n|;|,/)
    .map((item) => item.replace(/^\d+[\).\-\s]*/, "").trim())
    .filter(Boolean)
    .map(normalizeItem);
}

function splitActivities(text?: string) {
  return String(text ?? "")
    .split(/\n+/)
    .map((item) => item.replace(/^\d+[\).\-\s]*/, "").trim())
    .filter(Boolean)
    .map(normalizeSentence);
}

function unique(items: string[]) {
  return [...new Set(items)];
}

function detectCompetenciasFromActivity(activity: string, conhecimentos: string[], habilidades: string[], orgs: string[]) {
  const lower = activity.toLowerCase();
  const result: string[] = [];

  if (/atendimento|ligaç|ligac|e-mail|email|visitante|informação|informacao|comunica/.test(lower)) {
    result.push("Clareza", "Comunicação", "Escuta", "Responsabilidade");
  }

  if (/relat|planilha|document|contrato|correspond/.test(lower)) {
    result.push("Análise crítica", "Planejamento", "Clareza", "Organização");
  }

  if (/agenda|reuni|viagem|material|almox|compra|organiza/.test(lower)) {
    result.push("Organização", "Disciplina", "Foco em resultados", "Controle");
  }

  if (/arquivo|controle|cadastro|processo/.test(lower)) {
    result.push("Organização", "Atenção", "Disciplina", "Responsabilidade");
  }

  const baseText = [...conhecimentos, ...habilidades, ...orgs].join(" ").toLowerCase();

  if (/excel|planilha|office|word|document/.test(baseText)) {
    result.push("Organização", "Atenção");
  }

  if (/comunicação|comunicacao|redação|redacao|atendimento/.test(baseText)) {
    result.push("Clareza", "Comunicação");
  }

  if (/controle|financeiro|gestão|gestao|rotinas/.test(baseText)) {
    result.push("Responsabilidade", "Planejamento", "Foco em resultados");
  }

  if (result.length === 0) {
    result.push("Organização", "Responsabilidade", "Planejamento");
  }

  return unique(result);
}

function splitCompetenciasPorAtividade(text?: string) {
  const raw = String(text ?? "").trim().toLowerCase();
  if (!raw || raw === "ok" || raw === "sim" || raw === "validado" || raw === "pode seguir") {
    return [];
  }

  return String(text ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const labelMatch = line.match(/^atividade\s*(\d+)\s*:\s*(.*)$/i);
      const atividadeIndex = labelMatch ? Number(labelMatch[1]) : index + 1;
      const content = labelMatch ? labelMatch[2] : line;

      const competencias = content
        .split(/,|;/)
        .map((item) => normalizeItem(item))
        .filter(Boolean);

      return {
        atividadeIndex,
        competencias,
      };
    });
}

function buildCompetenciasPorAtividade(
  atividades: string[],
  conhecimentos: string[],
  habilidades: string[],
  orgs: string[],
  raw?: string
) {
  const manual = splitCompetenciasPorAtividade(raw);
  if (manual.length > 0) return manual;

  return atividades.map((atividade, index) => ({
    atividadeIndex: index + 1,
    competencias: detectCompetenciasFromActivity(atividade, conhecimentos, habilidades, orgs),
  }));
}

function detectGroup(competencia: string, conhecimentos: string[], habilidades: string[], orgs: string[]) {
  const lower = competencia.toLowerCase();
  const baseText = [...conhecimentos, ...habilidades, ...orgs].join(" ").toLowerCase();

  if (
    /agilidade|atenção|atencao|responsabilidade|disciplina|foco|planejamento|execução|execucao|produtividade|eficiência|eficiencia|controle/.test(lower)
  ) {
    return "Eficiência";
  }

  if (
    /comunicação|comunicacao|clareza|escuta|negociação|negociacao|relacionamento|interação|interacao/.test(lower)
  ) {
    return "Comunicação";
  }

  if (
    /análise|analise|crítica|critica|organização|organizacao|método|metodo|padronização|padronizacao/.test(lower)
  ) {
    return "Organização";
  }

  if (/comunicação|comunicacao|redação|redacao|atendimento/.test(baseText)) {
    return "Comunicação";
  }

  if (/excel|planilha|controle|rotinas|processo|gestão|gestao/.test(baseText)) {
    return "Eficiência";
  }

  return "Organização";
}

function splitGroupDistribution(text?: string) {
  const raw = String(text ?? "").trim().toLowerCase();
  if (!raw || raw === "ok" || raw === "sim" || raw === "validado" || raw === "pode seguir") {
    return [];
  }

  return String(text ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(":");
      const grupo = normalizeItem(parts[0] ?? "");
      const competencias = (parts.slice(1).join(":") || "")
        .split(/,|;/)
        .map((item) => normalizeItem(item))
        .filter(Boolean);

      return {
        grupo,
        competencias,
      };
    })
    .filter((item) => item.grupo && item.competencias.length > 0);
}

function buildGroupDistribution(
  competenciasPorAtividade: Array<{ atividadeIndex: number; competencias: string[] }>,
  conhecimentos: string[],
  habilidades: string[],
  orgs: string[],
  raw?: string
) {
  const manual = splitGroupDistribution(raw);
  if (manual.length > 0) return manual;

  const grouped: Record<string, string[]> = {};

  for (const entry of competenciasPorAtividade) {
    for (const competencia of entry.competencias) {
      const group = detectGroup(competencia, conhecimentos, habilidades, orgs);
      if (!grouped[group]) grouped[group] = [];
      grouped[group].push(competencia);
    }
  }

  return Object.entries(grouped).map(([grupo, competencias]) => ({
    grupo,
    competencias: unique(competencias),
  }));
}

function countIncidence(
  groupDistribution: Array<{ grupo: string; competencias: string[] }>,
  competenciasPorAtividade: Array<{ atividadeIndex: number; competencias: string[] }>
) {
  return groupDistribution
    .map((group) => {
      let incidencia = 0;

      for (const atividade of competenciasPorAtividade) {
        const hasMatch = atividade.competencias.some((comp) =>
          group.competencias.includes(comp)
        );
        if (hasMatch) incidencia += 1;
      }

      return {
        grupo: group.grupo,
        incidencia,
      };
    })
    .sort((a, b) => b.incidencia - a.incidencia);
}

function computeGrade(incidencia: number) {
  if (incidencia >= 9) return "Grau 5";
  if (incidencia >= 7) return "Grau 4";
  if (incidencia >= 5) return "Grau 3";
  if (incidencia >= 3) return "Grau 2";
  return "Grau 1";
}

function getGradeDescription(grau: string) {
  switch (grau) {
    case "Grau 5":
      return "Crítico / Alta Frequência (Eixo Central do Cargo)";
    case "Grau 4":
      return "Muito Relevante (Impacto Direto na Entrega)";
    case "Grau 3":
      return "Relevante (Frequência Média de Ativação)";
    case "Grau 2":
      return "Complementar (Suporte Operacional)";
    default:
      return "Específico / Ocasional";
  }
}

function getGroupColor(index: number) {
  const colors = ["#0284c7", "#10b981", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6"];
  return colors[index % colors.length];
}

export function buildMapeamentoCompetenciasReport(
  session: MapeamentoSession
): string {
  const cargo = normalizeSentence(session.cargo ?? "Não informado");
  const atividades = splitActivities(session.atividades);
  const conhecimentos = splitList(session.conhecimentos);
  const habilidades = splitList(session.habilidades);
  const competenciasOrganizacionais = splitList(session.competenciasOrganizacionais);

  const competenciasPorAtividade = buildCompetenciasPorAtividade(
    atividades,
    conhecimentos,
    habilidades,
    competenciasOrganizacionais,
    session.competenciasPorAtividade
  );

  const groupDistribution = buildGroupDistribution(
    competenciasPorAtividade,
    conhecimentos,
    habilidades,
    competenciasOrganizacionais,
    session.gruposSimilaridade
  );

  const gruposConsolidados = groupDistribution.map((item) => item.grupo);

  const incidencias = countIncidence(groupDistribution, competenciasPorAtividade).map(
    (item) => ({
      ...item,
      grau: computeGrade(item.incidencia),
      descricaoGrau: getGradeDescription(computeGrade(item.incidencia)),
    })
  );

  const grupoPrincipal = incidencias[0]?.grupo ?? "Não informado";
  const grauPrincipal = incidencias[0]?.grau ?? "Grau 1";
  const maxIncidencia = Math.max(...incidencias.map((i) => i.incidencia), 1);
  const totalAtividades = Math.max(atividades.length, 1);

  // Total unique competencies mapped across activities
  const todasCompetencias = unique(
    competenciasPorAtividade.flatMap((e) => e.competencias)
  );

  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const resumo = `O cargo de <strong>${escapeHtml(cargo)}</strong> exige um perfil predominantemente alinhado ao eixo de <strong>${escapeHtml(grupoPrincipal)}</strong> (${grauPrincipal}), indicando que comportamentos voltados a essa dimensão são vitais para a sustentabilidade e entrega com excelência na função. Os grupos complementares equilibram a rotina entre disciplina técnica, organização de processos e fluidez na comunicação interpessoal.`;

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

  <!-- CAPA / CABEÇALHO EXECUTIVO DO RELATÓRIO -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 14px; padding: 32px 24px; color: #ffffff !important; text-align: center; margin-bottom: 28px; box-shadow: 0 4px 12px rgba(15,23,42,0.15); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      METODOLOGIA CHIAVENATO &amp; GESTÃO POR COMPETÊNCIAS • ARQUITETURA DE CARGOS
    </p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 6px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Mapeamento de Competências do Cargo
    </h1>
    <p style="font-size: 18px; font-weight: 600; color: #38bdf8 !important; margin: 0 0 16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      ${escapeHtml(cargo)}
    </p>
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; font-size: 12px; font-weight: 700; padding: 4px 14px; border-radius: 20px; letter-spacing: 0.5px; text-transform: uppercase; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
        Perfil Homologado • Modelo CHA
      </span>
    </div>
    <p style="font-size: 13px; color: #cbd5e1 !important; margin: 0; font-weight: 400; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Emitido em ${dataAtual} • Stacker Corporate Assessment
    </p>
  </div>

  <!-- CONTEXTO E METODOLOGIA -->
  <div style="background: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 8px; padding: 16px 20px; margin-bottom: 28px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #0369a1; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <strong>Diretriz Metodológica:</strong> Este relatório estabelece a matriz de competências do cargo com base no tripé <strong>CHA (Conhecimentos, Habilidades e Atitudes)</strong>. As atividades do cargo atuam como sinalizadores comportamentais práticos, conectando o saber técnico à execução e mensurando a criticidade operacional dos grupos de competência por frequência de ativação.
    </p>
  </div>

  <!-- QUADRO DE METADADOS / KPIS EXECUTIVOS -->
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 32px;">
    
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Cargo Mapeado</p>
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0; word-break: break-word;">${escapeHtml(cargo)}</p>
    </div>

    <div style="background: #eff6ff; border: 2px solid #0284c7; border-radius: 10px; padding: 14px 16px; text-align: center; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; color: #0284c7; margin: 0 0 4px; font-weight: 700;">Eixo Dominante</p>
      <p style="font-size: 16px; font-weight: 800; color: #0284c7; margin: 0;">${escapeHtml(grupoPrincipal)}</p>
      <span style="display: inline-block; font-size: 11px; font-weight: 600; color: #0369a1; margin-top: 2px;">${grauPrincipal}</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Atividades Sinalizadoras</p>
      <p style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0;">${atividades.length}</p>
      <span style="font-size: 11px; color: #64748b;">tarefas auditadas</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Competências Técnicas</p>
      <p style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0;">${conhecimentos.length + habilidades.length}</p>
      <span style="font-size: 11px; color: #64748b;">${conhecimentos.length} saberes • ${habilidades.length} fazer</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Competências Atitudinais</p>
      <p style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0;">${todasCompetencias.length}</p>
      <span style="font-size: 11px; color: #64748b;">${gruposConsolidados.length} grupos consolidados</span>
    </div>

  </div>

  <!-- SEÇÃO 1: ATIVIDADES DO CARGO (SINALIZADORES OPERACIONAIS) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    1. Atividades do Cargo (Sinalizadores Operacionais)
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Relação das rotinas e atribuições essenciais que acionam os comportamentos observáveis esperados para o cargo.
  </p>

  <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 28px;">
    ${atividades
      .map(
        (item, index) => `
      <div style="display: flex; align-items: flex-start; gap: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px;">
        <span style="display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: #0f172a; color: #ffffff; font-size: 12px; font-weight: 700; shrink: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          ${index + 1}
        </span>
        <div style="flex: 1;">
          <p style="font-size: 14px; font-weight: 500; color: #1e293b; margin: 0; line-height: 1.5;">
            ${escapeHtml(item)}
          </p>
        </div>
      </div>
    `
      )
      .join("")}
  </div>

  <!-- SEÇÃO 2: MATRIZ DE COMPETÊNCIAS TÉCNICAS (SABER & SABER FAZER) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    2. Matriz de Competências Técnicas (Saber &amp; Saber Fazer)
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Diferenciação analítica entre os saberes teóricos/conceituais e as habilidades práticas/instrumentais indispensáveis para o cargo.
  </p>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 28px;">
    
    <!-- CARD: CONHECIMENTOS (SABER) -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; border-radius: 10px; padding: 20px;">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
        <span style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #0284c7; letter-spacing: 1px;">Saber Teórico / Conceitual</span>
      </div>
      <h3 style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 0 0 14px;">Conhecimentos Exigidos</h3>
      <ul style="margin: 0; padding-left: 18px; color: #334155; font-size: 13px; line-height: 1.8;">
        ${conhecimentos.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </div>

    <!-- CARD: HABILIDADES (SABER FAZER) -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #10b981; border-radius: 10px; padding: 20px;">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
        <span style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #10b981; letter-spacing: 1px;">Saber Fazer / Instrumental</span>
      </div>
      <h3 style="font-size: 16px; font-weight: 700; color: #0f172a; margin: 0 0 14px;">Habilidades Práticas</h3>
      <ul style="margin: 0; padding-left: 18px; color: #334155; font-size: 13px; line-height: 1.8;">
        ${habilidades.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </div>

  </div>

  <!-- SEÇÃO 3: COMPETÊNCIAS COMPORTAMENTAIS POR ATIVIDADE (ATITUDES) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    3. Competências Comportamentais por Atividade (Atitudes)
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Mapeamento atitudinal que correlaciona cada atividade à postura comportamental observável exigida para assegurar conformidade e resultado.
  </p>

  <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 32px;">
    ${competenciasPorAtividade
      .map((entry) => {
        const atividadeTexto = atividades[entry.atividadeIndex - 1] ?? `Atividade ${entry.atividadeIndex}`;
        return `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
            <span style="display: inline-block; background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 6px; text-transform: uppercase; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
              Atividade ${entry.atividadeIndex}
            </span>
          </div>
          <p style="font-size: 14px; font-weight: 600; color: #1e293b; margin: 0 0 12px; line-height: 1.5;">
            ${escapeHtml(atividadeTexto)}
          </p>
          <div>
            <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin: 0 0 6px; letter-spacing: 0.5px;">
              Competências Comportamentais Acionadas:
            </p>
            <div style="display: flex; flex-wrap: wrap; gap: 6px;">
              ${entry.competencias
                .map(
                  (comp) => `
                <span style="background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 14px; display: inline-block; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
                  ${escapeHtml(comp)}
                </span>
              `
                )
                .join("")}
            </div>
          </div>
        </div>
      `;
      })
      .join("")}
  </div>

  <!-- SEÇÃO 4: GRUPOS CONSOLIDADOS & GRAU DE CRITICIDADE -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    4. Grupos Consolidados &amp; Frequência de Incidência
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Consolidação semântica das competências e mensuração da intensidade com que cada grupo é acionado nas atividades do cargo.
  </p>

  <!-- GRÁFICO SVG DE INCIDÊNCIA DOS GRUPOS -->
  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 22px; margin-bottom: 20px;">
    <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 16px; text-transform: uppercase; letter-spacing: 0.5px;">
      Intensidade Operacional por Grupo de Competência
    </h3>
    
    <div style="display: flex; flex-direction: column; gap: 14px;">
      ${incidencias
        .map((item, idx) => {
          const percent = Math.min(100, Math.round((item.incidencia / totalAtividades) * 100));
          const color = getGroupColor(idx);
          return `
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-size: 13px; font-weight: 700; color: #0f172a;">${escapeHtml(item.grupo)}</span>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 12px; font-weight: 600; color: #334155;">${item.incidencia} de ${totalAtividades} atividades (${percent}%)</span>
                <span style="background: #0f172a; color: #ffffff; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 12px;">${escapeHtml(item.grau)}</span>
              </div>
            </div>
            <div style="background: #e2e8f0; border-radius: 6px; height: 10px; overflow: hidden; width: 100%;">
              <div style="background: ${color} !important; width: ${percent}%; height: 100%; border-radius: 6px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;"></div>
            </div>
          </div>
        `;
        })
        .join("")}
    </div>
  </div>

  <!-- TABELA ANALÍTICA DE INCIDÊNCIA E GRAU -->
  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 32px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Eixo de Competências</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Competências Agrupadas</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; text-align: center;">Incidência</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Grau de Criticidade</th>
        </tr>
      </thead>
      <tbody>
        ${incidencias
          .map((item, idx) => {
            const groupMatch = groupDistribution.find((g) => g.grupo.toLowerCase() === item.grupo.toLowerCase());
            const comps = groupMatch ? groupMatch.competencias.join(", ") : "—";
            const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
            return `
            <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
              <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">${escapeHtml(item.grupo)}</td>
              <td style="padding: 12px 16px; color: #475569;">${escapeHtml(comps)}</td>
              <td style="padding: 12px 16px; text-align: center; font-weight: 700; color: #0284c7;">${item.incidencia} atividades</td>
              <td style="padding: 12px 16px;">
                <span style="display: inline-block; background: #e0f2fe; color: #0369a1; font-weight: 700; font-size: 11px; padding: 2px 8px; border-radius: 4px; margin-right: 6px;">
                  ${escapeHtml(item.grau)}
                </span>
                <span style="font-size: 12px; color: #64748b;">${escapeHtml(item.descricaoGrau)}</span>
              </td>
            </tr>
          `;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <!-- SEÇÃO 5: COMPETÊNCIAS ORGANIZACIONAIS (CULTURA CORPORATIVA) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    5. Competências Organizacionais (Diretrizes Transversais)
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Atributos de postura corporativa requeridos de forma institucional para sustentar os valores e a cultura da empresa.
  </p>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #6366f1; border-radius: 10px; padding: 20px; margin-bottom: 32px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #6366f1; margin: 0 0 8px; letter-spacing: 1px;">
      Valores e Postura Corporativa
    </p>
    <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px;">
      ${competenciasOrganizacionais
        .map(
          (item) => `
        <span style="background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; font-size: 13px; font-weight: 600; padding: 6px 14px; border-radius: 20px; display: inline-block; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          ${escapeHtml(item)}
        </span>
      `
        )
        .join("")}
    </div>
  </div>

  <!-- SEÇÃO 6: DIAGNÓSTICO E FATORES CRÍTICOS DE SUCESSO -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    6. Diagnóstico do Perfil e Fatores Críticos de Sucesso
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Análise estratégica de forças propulsoras e pontos de vulnerabilidade para nortear decisões de recrutamento e desenvolvimento.
  </p>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 32px;">
    
    <!-- CARD: PONTOS FORTES E ALAVANCAS -->
    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #10b981; border-radius: 10px; padding: 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #166534; margin: 0 0 4px; letter-spacing: 0.5px;">Alavancas de Alta Performance</p>
      <h3 style="font-size: 15px; font-weight: 700; color: #14532d; margin: 0 0 10px;">Forças Propulsoras do Cargo</h3>
      <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #166534; line-height: 1.7;">
        <li>Predomínio do eixo <strong>${escapeHtml(grupoPrincipal)}</strong>, assegurando alta aderência operacional e consistência de entregas.</li>
        <li>Clara correspondência entre os saberes teóricos e a prática operacional diária.</li>
        <li>Base atitudinal mapeada favorece autonomia e previsibilidade na execução.</li>
      </ul>
    </div>

    <!-- CARD: PONTOS DE ATENÇÃO / GAPS POTENCIAIS -->
    <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 10px; padding: 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #92400e; margin: 0 0 4px; letter-spacing: 0.5px;">Requisitos de Nivelamento</p>
      <h3 style="font-size: 15px; font-weight: 700; color: #78350f; margin: 0 0 10px;">Vulnerabilidades &amp; Acompanhamento</h3>
      <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #92400e; line-height: 1.7;">
        <li>Profissionais com perfil puramente conceitual podem apresentar atrito no ritmo operacional do cargo.</li>
        <li>Exigência de alinhamento contínuo às competências organizacionais durante o período de experiência (90 dias).</li>
        <li>Necessidade de aferição prática no processo seletivo para validar as habilidades instrumentais descritas.</li>
      </ul>
    </div>

  </div>

  <!-- SEÇÃO 7: APLICAÇÕES PRÁTICAS NO CICLO DE RH -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    7. Guia de Aplicação nos Subsistemas de Gente &amp; Gestão
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Diretrizes táticas para integrar esta matriz aos processos de atração, gestão e retenção de talentos da organização.
  </p>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 32px;">
    
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px;">
      <span style="display: inline-block; background: #0284c7; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 8px;">
        R&amp;S
      </span>
      <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 6px;">Atração &amp; Seleção</h3>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Conduzir entrevistas por competências focadas em situações reais que ativem o grupo <strong>${escapeHtml(grupoPrincipal)}</strong> e testes técnicos práticos.
      </p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px;">
      <span style="display: inline-block; background: #10b981; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 8px;">
        Performance
      </span>
      <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 6px;">Avaliação de Desempenho</h3>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Adotar os comportamentos observáveis desta matriz como réguas avaliativas para ciclos de feedback 180° e 360°.
      </p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px;">
      <span style="display: inline-block; background: #8b5cf6; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 8px;">
        Desenvolvimento
      </span>
      <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 6px;">PDI &amp; Treinamento</h3>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Montar trilhas de onboarding e capacitação acelerada abordando os saberes e ferramentas de maior grau de criticidade.
      </p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px;">
      <span style="display: inline-block; background: #f59e0b; color: #ffffff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 8px;">
        Carreira
      </span>
      <h3 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 6px;">Cargos &amp; Sucessão</h3>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Subsidiar o plano de cargos e salários com pesos objetivos de complexidade para dimensionamento de faixas salariais.
      </p>
    </div>

  </div>

  <!-- SEÇÃO 8: RESUMO EXECUTIVO E CONCLUSÃO -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    8. Resumo Executivo e Homologação
  </h2>
  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 22px; margin-bottom: 24px;">
    <p style="font-size: 14px; line-height: 1.7; color: #334155; margin: 0 0 12px;">
      ${resumo}
    </p>
    <p style="font-size: 13px; line-height: 1.6; color: #64748b; margin: 0;">
      A homologação deste mapeamento serve como balizador institucional de conformidade e excelência operacional para a liderança direta, business partners e profissionais de gestão de pessoas da organização.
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
