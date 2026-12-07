import {
  classifyRoleLevel,
} from "./parecer-metrics";
import {
  getNextParecerQuestion,
  isParecerReady,
  updateParecerSession,
  type ParecerField,
  type ParecerSession,
} from "./parecer-flow";

export function initializeParecerSession(): ParecerSession {
  return {
    status: "in_progress",
    reportStatus: "pending",
    reportMarkdown: null,
  };
}

export function applyParecerAnswer(
  session: ParecerSession,
  field: ParecerField,
  answer: string
): ParecerSession {
  const updated = updateParecerSession(session, field, answer);

  if (field === "vaga" && answer.trim()) {
    updated.nivelVaga = classifyRoleLevel(answer);
  }

  return updated;
}

export function getNextParecerStep(session: ParecerSession): {
  field: ParecerField;
  question: string;
} | null {
  return getNextParecerQuestion(session);
}

function safe(value?: string | null, fallback = "Não informado"): string {
  const text = value?.trim();
  return text && text.length > 0 ? text : fallback;
}

function escapeHtml(value?: string | null): string {
  return safe(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function listFromText(value?: string | null): string[] {
  const raw = value?.trim();
  if (!raw) return ["Não informado"];
  return raw
    .split(/\n|;|•/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function bulletList(value?: string | null): string {
  return `<ul style="margin:0 0 16px 20px; padding:0; color:#334155; line-height:1.6;">${listFromText(value)
    .map((item) => `<li style="margin-bottom:4px;">${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function recommendationLabel(value?: string | null): string {
  const text = safe(value).toLowerCase();
  if (text.includes("restr")) return "Aprovado com Restrições";
  if (text.includes("reprov")) return "Reprovado";
  return "Aprovado";
}

function recommendationColor(value?: string | null): string {
  const text = safe(value).toLowerCase();
  if (text.includes("restr")) return "#f59e0b";
  if (text.includes("reprov")) return "#ef4444";
  return "#10b981";
}

function buildGerencialParecer(session: ParecerSession): string {
  const recomendacao = recommendationLabel(session.recomendacaoFinal);
  const recColor = recommendationColor(session.recomendacaoFinal);
  const responsavel = safe(session.entrevistadores, "Não informado na coleta");
  const validacaoGestor = safe(session.validacaoGestor, "Não informado na coleta");
  const aprovacaoFinalRh = safe(session.aprovacaoFinalRh, "Não informado na coleta");
  const dateStr = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return `
<style>
  @media print {
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
    body {
      background: #ffffff !important;
    }
  }
  .parecer-table-wrapper {
    overflow-x: auto;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    margin-bottom: 24px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  }
  .parecer-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    text-align: left;
  }
  .parecer-table th {
    background-color: #f8fafc !important;
    color: #475569;
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 12px 16px;
    border-bottom: 1px solid #e2e8f0;
  }
  .parecer-table td {
    padding: 12px 16px;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: top;
    line-height: 1.5;
  }
  .parecer-table tr:last-child td {
    border-bottom: none;
  }
  .parecer-table tr:nth-child(even) td {
    background-color: #fafbfd;
  }
</style>

<section style="background:#ffffff; border-radius:16px; padding:32px; color:#334155; margin-bottom:24px; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">

  <!-- CAPA / CABEÇALHO DO RELATÓRIO -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 16px; padding: 36px 28px; color: #ffffff !important; text-align: center; margin-bottom: 24px; box-shadow: 0 8px 20px rgba(15,23,42,0.12); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2.5px; color: #94a3b8 !important; margin: 0 0 10px; font-weight:700; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Relatório Técnico • Avaliação Executiva de Entrevista</p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 8px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Parecer Técnico de Entrevista</h1>
    <p style="font-size: 14px; color: #cbd5e1 !important; margin: 0 0 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Avaliação de Liderança, Competências &amp; Fit Organizacional • Gerado em ${dateStr}</p>
    <div style="display: inline-block; background: ${recColor} !important; color: #ffffff !important; padding: 8px 26px; border-radius: 9999px; font-size: 14px; font-weight: 700; letter-spacing: 0.3px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      ${escapeHtml(recomendacao)}
    </div>
  </div>

  <!-- AVISO DE CONFIDENCIALIDADE -->
  <div style="background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 0 8px 8px 0; padding: 12px 18px; margin-bottom: 24px; font-size: 13px; color: #1e40af; line-height: 1.5;">
    <strong>Documento Executivo Confidencial:</strong> Este parecer técnico consolida a análise estruturada de competências técnicas, traços comportamentais e potencial de entrega para fins de tomada de decisão de contratação ou movimentação gerencial.
  </div>

  <!-- METADADOS GRID -->
  <div style="background:#f8fafc !important; border:1px solid #e2e8f0; border-radius:14px; padding:22px; margin-bottom:28px; display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:16px; box-shadow:0 1px 3px rgba(0,0,0,0.02); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Candidato(a)</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.candidato)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Vaga Alvo</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.vaga)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Organização</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.empresa)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Data da Entrevista</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.dataEntrevista)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Entrevistador(es)</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.entrevistadores)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Status do Parecer</span><strong style="color:${recColor}; font-size:15px;">${escapeHtml(recomendacao)}</strong></div>
  </div>

  <!-- CALLOUT DE METODOLOGIA STACKER -->
  <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 22px; margin-bottom: 28px; display: flex; align-items: flex-start; gap: 14px;">
    <div style="font-size: 22px; line-height: 1;">📋</div>
    <div style="font-size: 13px; color: #166534; line-height: 1.6;">
      <strong style="display: block; font-size: 14px; margin-bottom: 4px; color: #14532d;">Metodologia de Avaliação por Evidências Stacker</strong>
      A avaliação técnica e comportamental de liderança é calibrada por evidências factuais coletadas ao longo de entrevistas estruturadas baseadas no método STAR (Situação, Tarefa, Ação e Resultado), minimizando vieses subjetivos e garantindo alinhamento aos requisitos do cargo.
    </div>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">1. Resumo Executivo</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Candidato:</strong> ${escapeHtml(session.candidato)} &nbsp;|&nbsp; <strong>Experiência Acumulada:</strong> ${escapeHtml(session.experienciaTotalENivel)}</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Síntese da Avaliação:</strong> Candidato com trajetória aderente ao contexto da vaga, apresentando evidências observáveis em liderança, comunicação estratégica, acompanhamento de rotina, estruturação de processos e interface com indicadores-chave. A análise final aponta coerência entre histórico, repertório apresentado e exigências típicas de uma posição gerencial.</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">2. Dados Pessoais e Contexto</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px; display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:16px;">
    <div><span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block; margin-bottom:2px;">Residência &amp; Disponibilidade</span><p style="margin:0; color:#1e293b; font-size:13px; line-height:1.5;">${escapeHtml(session.residenciaDisponibilidade)}</p></div>
    <div><span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block; margin-bottom:2px;">Mobilidade Geográfica</span><p style="margin:0; color:#1e293b; font-size:13px; line-height:1.5;">${escapeHtml(session.mobilidadeGeografica)}</p></div>
    <div><span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block; margin-bottom:2px;">Contexto da Contratação</span><p style="margin:0; color:#1e293b; font-size:13px; line-height:1.5;">${escapeHtml(session.contextoContratacao)}</p></div>
    <div><span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block; margin-bottom:2px;">Motivação Apresentada</span><p style="margin:0; color:#1e293b; font-size:13px; line-height:1.5;">${escapeHtml(session.motivacao)}</p></div>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">3. Formação Acadêmica e Desenvolvimento</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 12px 0; color:#334155; line-height:1.6;"><strong>Educação Formal:</strong> ${escapeHtml(session.formacao)}</p>
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Certificações e Formação Complementar:</strong></p>
    <div style="margin:0 0 16px 0;">${bulletList(session.certificacoes)}</div>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Idiomas:</strong> ${escapeHtml(session.idiomas)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">4. Trajetória Profissional</h2>
  <div class="parecer-table-wrapper">
    <table class="parecer-table">
      <thead>
        <tr>
          <th>Período</th>
          <th>Cargo</th>
          <th>Empresa</th>
          <th>Setor</th>
          <th>Equipe Liderada</th>
          <th>Responsabilidades-chave</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Histórico recente</td>
          <td><strong>${escapeHtml(session.vaga)}</strong></td>
          <td>${escapeHtml(session.empresa)}</td>
          <td>Operações / Negócios</td>
          <td>Equipe direta &amp; indireta</td>
          <td>${escapeHtml(session.trajetoria)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div style="background:#f8fafc; border-left:4px solid #64748b; border-radius:0 8px 8px 0; padding:14px 18px; margin-bottom:24px;">
    <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:6px;">Análise da Progressão de Carreira:</strong>
    <ul style="margin:0 0 0 18px; padding:0; color:#334155; font-size:13px; line-height:1.6;">
      <li>${escapeHtml(session.progressaoCarreira)}</li>
      <li>${escapeHtml(session.movimentacoes)}</li>
      <li>A trajetória apresentada indica robustez para atuação no nível gerencial avaliado, com histórico de entrega consistente.</li>
    </ul>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">5. Avaliação de Competências Técnicas para Liderança</h2>
  <div class="parecer-table-wrapper">
    <table class="parecer-table">
      <thead>
        <tr>
          <th>Competência Técnica</th>
          <th>Nível Esperado</th>
          <th>Nível Apresentado</th>
          <th>Evidência Observada</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Conhecimento do negócio/setor</strong></td>
          <td>Avançado</td>
          <td><span style="color:#10b981; font-weight:600;">Intermediário / Avançado</span></td>
          <td>${escapeHtml(session.conhecimentoNegocioSetor)}</td>
        </tr>
        <tr>
          <td><strong>Gestão de processos &amp; rotina</strong></td>
          <td>Avançado</td>
          <td><span style="color:#10b981; font-weight:600;">Avançado</span></td>
          <td>${escapeHtml(session.gestaoProcessos)}</td>
        </tr>
        <tr>
          <td><strong>Análise de dados &amp; KPIs</strong></td>
          <td>Intermediário</td>
          <td><span style="color:#10b981; font-weight:600;">Intermediário</span></td>
          <td>${escapeHtml(session.analiseKpis)}</td>
        </tr>
        <tr>
          <td><strong>Planejamento estratégico &amp; priorização</strong></td>
          <td>Intermediário</td>
          <td><span style="color:#10b981; font-weight:600;">Intermediário</span></td>
          <td>${escapeHtml(session.planejamentoPriorizacao)}</td>
        </tr>
        <tr>
          <td><strong>Gestão orçamentária &amp; custos</strong></td>
          <td>Intermediário</td>
          <td><span style="color:#f59e0b; font-weight:600;">Básico / Intermediário</span></td>
          <td>${escapeHtml(session.gestaoOrcamento)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div style="background:#fffbeb; border:1px solid #fef3c7; border-radius:10px; padding:16px 20px; margin-bottom:24px;">
    <strong style="color:#92400e; font-size:13px; display:block; margin-bottom:4px;">Gaps Técnicos Identificados:</strong>
    <p style="margin:0; color:#78350f; font-size:13px; line-height:1.5;">${escapeHtml(session.pontosDesenvolvimento)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">6. Avaliação de Competências Comportamentais &amp; Liderança</h2>
  <div class="parecer-table-wrapper">
    <table class="parecer-table">
      <thead>
        <tr>
          <th>Competência Comportamental</th>
          <th>Manifesta?</th>
          <th>Nível Avaliado</th>
          <th>Comportamentos Observados na Entrevista</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Liderança e Visão Estratégica</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Médio / Alto</td>
          <td>${escapeHtml(session.evidenciasLideranca || session.estiloLideranca)}</td>
        </tr>
        <tr>
          <td><strong>Comunicação e Influência</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Alto</td>
          <td>${escapeHtml(session.comunicacao)}</td>
        </tr>
        <tr>
          <td><strong>Tomada de Decisão sob Pressão</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Médio</td>
          <td>${escapeHtml(session.tomadaDecisao)}</td>
        </tr>
        <tr>
          <td><strong>Gestão de Conflitos e Mediação</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Médio / Alto</td>
          <td>${escapeHtml(session.gestaoConflitos)}</td>
        </tr>
        <tr>
          <td><strong>Desenvolvimento de Pessoas &amp; Coaching</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Alto</td>
          <td>${escapeHtml(session.desenvolvimentoPessoas)}</td>
        </tr>
        <tr>
          <td><strong>Orientação para Resultados &amp; Eficiência</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Alto</td>
          <td>${escapeHtml(session.focoResultados)}</td>
        </tr>
        <tr>
          <td><strong>Adaptabilidade e Resiliência</strong></td>
          <td><span style="color:#10b981; font-weight:700;">Sim</span></td>
          <td>Alto</td>
          <td>${escapeHtml(session.adaptabilidade)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">7. Estilo de Liderança Predominante</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Estilo Predominante:</strong> <span style="color:#0f172a; font-weight:700;">${escapeHtml(session.estiloLideranca)}</span></p>
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Flexibilidade de Ajuste:</strong> Média / Alta</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Análise Comportamental do Perfil:</strong> O discurso e os exemplos apresentados pelo candidato evidenciam uma liderança focada na clareza de expectativas, organização sistemática, acompanhamento próximo de equipe, mediação orientada a fatos e construção de rotina sustentável.</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">8. Performance em Instrumentos &amp; Referências</h2>
  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:18px; margin-bottom:24px;">
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px;">
      <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:6px; text-transform:uppercase; letter-spacing:0.5px;">Testes e Avaliações Técnicas:</strong>
      <p style="margin:0 0 8px 0; color:#334155; font-size:13px; line-height:1.5;">${escapeHtml(session.testes)}</p>
      <span style="font-size:11px; color:#64748b; font-style:italic;">Ferramentas aplicadas e validadas na coleta.</span>
    </div>
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px;">
      <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:6px; text-transform:uppercase; letter-spacing:0.5px;">Referências Profissionais:</strong>
      <p style="margin:0 0 8px 0; color:#334155; font-size:13px; line-height:1.5;">${escapeHtml(session.referencias)}</p>
      <span style="font-size:11px; color:#64748b; font-style:italic;">Checagem de histórico com lideranças anteriores.</span>
    </div>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">9. Aderência Cultural &amp; Fit com a Equipe</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Alinhamento com Valores Organizacionais:</strong> ${escapeHtml(session.aderenciaCultural)}</p>
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Compatibilidade com o Time:</strong> O perfil demonstra elevada capacidade de integração em ambientes que demandam liderança próxima, estruturação de fluxos operacionais, disciplina na medição de indicadores e colaboração interdisciplinar.</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Visão Estratégica dos Desafios:</strong> ${escapeHtml(session.contextoContratacao)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">10. Síntese de Forças e Desafios</h2>
  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:18px; margin-bottom:24px;">
    <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px; padding:20px;">
      <strong style="display:block; font-size:13px; color:#166534; margin-bottom:10px; text-transform:uppercase; letter-spacing:0.5px;">✓ Principais Fortalezas Observadas:</strong>
      <div style="margin:0;">${bulletList(session.evidenciasLideranca || session.competenciasComportamentais)}</div>
    </div>
    <div style="background:#fffbeb; border:1px solid #fef3c7; border-radius:12px; padding:20px;">
      <strong style="display:block; font-size:13px; color:#92400e; margin-bottom:10px; text-transform:uppercase; letter-spacing:0.5px;">⚠ Oportunidades de Desenvolvimento:</strong>
      <div style="margin:0;">${bulletList(session.pontosDesenvolvimento)}</div>
    </div>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">11. Matriz de Mitigação de Riscos</h2>
  <div class="parecer-table-wrapper">
    <table class="parecer-table">
      <thead>
        <tr>
          <th>Ponto de Atenção / Desafio</th>
          <th>Impacto Potencial</th>
          <th>Mitigação Recomendada</th>
          <th>Janela de Acompanhamento</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(session.pontosDesenvolvimento)}</td>
          <td><span style="color:#d97706; font-weight:600;">Médio</span></td>
          <td>Onboarding estruturado com metas de alinhamento, mentoria do gestor e plano de desenvolvimento individual (PDI) focal.</td>
          <td>30 a 90 dias</td>
        </tr>
      </tbody>
    </table>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">12. Recomendação Final da Avaliação</h2>
  <div style="background: #ffffff; border: 2px solid ${recColor}; border-radius: 14px; padding: 24px; margin-bottom: 28px; box-shadow: 0 4px 12px rgba(0,0,0,0.04);">
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
      <span style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:#64748b;">Parecer Sintético da Banca</span>
      <span style="background:${recColor}; color:#ffffff; padding:6px 18px; border-radius:9999px; font-size:13px; font-weight:700;">${escapeHtml(recomendacao)}</span>
    </div>
    <p style="margin:0 0 12px 0; color:#1e293b; font-size:14px; line-height:1.6;">
      <strong>Parecer Técnico:</strong> Com base na análise detalhada das evidências coletadas, o candidato apresenta sólida aderência ao escopo da vaga, demonstrando maturidade profissional, consistência em liderança operacional, capacidade analítica e disciplina de execução.
    </p>
    <p style="margin:0; color:#475569; font-size:13px; line-height:1.6;">
      <strong>Conclusão e Encaminhamento:</strong> A banca recomenda o avanço do candidato para as etapas finais de validação decisória, condicionando a integração ao cumprimento dos direcionamentos do plano de onboarding e desenvolvimento inicial.
    </p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">Diretrizes para o Gestor Imediato</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:22px; margin-bottom:32px;">
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Integração Inicial:</strong> Apresentar nos primeiros 15 dias os principais fluxos de interface, metas de curto prazo e os gargalos prioritários da operação.</p>
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Estilo de Gestão Recomendado:</strong> Funciona com alta performance sob gestão por objetivos (MBO), alinhamento claro de escopo e autonomia progressiva baseada em checkpoints quinzenais.</p>
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Alavancagem de Resultados:</strong> Envolver o profissional desde o início nos comitês de produtividade, revisão de processos e planejamento operacional.</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Checkpoints de Acompanhamento:</strong> Realizar sessões de feedback formal aos 30, 60 e 90 dias com foco nos pontos de desenvolvimento mapeados neste relatório.</p>
  </div>

  <!-- ASSINATURAS E VALIDAÇÃO EM 3 CARDS -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:20px;">Validação e Assinaturas</h2>
  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:18px; margin-top:24px; margin-bottom:36px;">
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(responsavel)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Responsável Técnico / RH</span>
    </div>
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(validacaoGestor)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Gestor Imediato / Liderança</span>
    </div>
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(aprovacaoFinalRh)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Aprovação Final / Diretoria</span>
    </div>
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

function buildFallbackParecer(session: ParecerSession): string {
  const recomendacao = recommendationLabel(session.recomendacaoFinal);
  const recColor = recommendationColor(session.recomendacaoFinal);
  const responsavel = safe(session.entrevistadores, "Não informado na coleta");
  const validacaoGestor = safe(session.validacaoGestor, "Não informado na coleta");
  const aprovacaoFinalRh = safe(session.aprovacaoFinalRh, "Não informado na coleta");
  const dateStr = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return `
<style>
  @media print {
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
    body {
      background: #ffffff !important;
    }
  }
</style>

<section style="background:#ffffff; border-radius:16px; padding:32px; color:#334155; margin-bottom:24px; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">

  <!-- CAPA / CABEÇALHO DO RELATÓRIO -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 16px; padding: 36px 28px; color: #ffffff !important; text-align: center; margin-bottom: 24px; box-shadow: 0 8px 20px rgba(15,23,42,0.12); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2.5px; color: #94a3b8 !important; margin: 0 0 10px; font-weight:700; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Relatório Técnico • Avaliação de Entrevista</p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 8px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Parecer Técnico de Entrevista</h1>
    <p style="font-size: 14px; color: #cbd5e1 !important; margin: 0 0 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Avaliação de Perfil, Competências &amp; Fit Operacional • Gerado em ${dateStr}</p>
    <div style="display: inline-block; background: ${recColor} !important; color: #ffffff !important; padding: 8px 26px; border-radius: 9999px; font-size: 14px; font-weight: 700; letter-spacing: 0.3px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      ${escapeHtml(recomendacao)}
    </div>
  </div>

  <!-- AVISO DE CONFIDENCIALIDADE -->
  <div style="background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 0 8px 8px 0; padding: 12px 18px; margin-bottom: 24px; font-size: 13px; color: #1e40af; line-height: 1.5;">
    <strong>Documento Executivo Confidencial:</strong> Este parecer técnico consolida a avaliação de competências técnicas, traços comportamentais e potencial de contribuição para a tomada de decisão do processo seletivo.
  </div>

  <!-- METADADOS GRID -->
  <div style="background:#f8fafc !important; border:1px solid #e2e8f0; border-radius:14px; padding:22px; margin-bottom:28px; display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:16px; box-shadow:0 1px 3px rgba(0,0,0,0.02); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Candidato(a)</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.candidato)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Vaga Alvo</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.vaga)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Organização</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.empresa)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Data da Entrevista</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.dataEntrevista)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Entrevistador(es)</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(session.entrevistadores)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Status do Parecer</span><strong style="color:${recColor}; font-size:15px;">${escapeHtml(recomendacao)}</strong></div>
  </div>

  <!-- CALLOUT DE METODOLOGIA STACKER -->
  <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 22px; margin-bottom: 28px; display: flex; align-items: flex-start; gap: 14px;">
    <div style="font-size: 22px; line-height: 1;">📋</div>
    <div style="font-size: 13px; color: #166534; line-height: 1.6;">
      <strong style="display: block; font-size: 14px; margin-bottom: 4px; color: #14532d;">Metodologia de Avaliação por Evidências Stacker</strong>
      A análise é fundamentada em critérios objetivos e comportamentos observados ao longo da entrevista estruturada, cruzando requisitos do cargo, domínio prático e coerência de trajetória profissional.
    </div>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">1. Resumo Executivo e Contexto</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Candidato(a):</strong> ${escapeHtml(session.candidato)} &nbsp;|&nbsp; <strong>Experiência Acumulada:</strong> ${escapeHtml(session.experienciaTotalENivel)}</p>
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Residência e Disponibilidade:</strong> ${escapeHtml(session.residenciaDisponibilidade)}</p>
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Contexto da Oportunidade:</strong> ${escapeHtml(session.contextoContratacao)}</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Motivação Apresentada:</strong> ${escapeHtml(session.motivacao)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">2. Formação Acadêmica e Qualificações</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Formação Acadêmica Principal:</strong> ${escapeHtml(session.formacao)}</p>
    <p style="margin:0 0 8px 0; color:#334155; line-height:1.6;"><strong>Cursos e Certificações Complementares:</strong></p>
    <div style="margin:0 0 12px 0;">${bulletList(session.certificacoes)}</div>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Idiomas:</strong> ${escapeHtml(session.idiomas)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">3. Trajetória Profissional e Domínio Técnico</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 12px 0; color:#334155; line-height:1.6;"><strong>Síntese da Trajetória:</strong> ${escapeHtml(session.trajetoria)}</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Conhecimento do Setor &amp; Função:</strong> ${escapeHtml(session.conhecimentoNegocioSetor)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">4. Avaliação de Competências</h2>
  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:18px; margin-bottom:24px;">
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px;">
      <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;">Competências Técnicas:</strong>
      <p style="margin:0 0 10px 0; color:#334155; font-size:13px; line-height:1.6;">${escapeHtml(session.competenciasTecnicas)}</p>
      <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;">Foco em Resultados:</strong>
      <p style="margin:0; color:#334155; font-size:13px; line-height:1.6;">${escapeHtml(session.focoResultados)}</p>
    </div>
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px;">
      <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;">Competências Comportamentais:</strong>
      <p style="margin:0 0 10px 0; color:#334155; font-size:13px; line-height:1.6;">${escapeHtml(session.competenciasComportamentais)}</p>
      <strong style="display:block; font-size:13px; color:#0f172a; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;">Comunicação e Articulação:</strong>
      <p style="margin:0; color:#334155; font-size:13px; line-height:1.6;">${escapeHtml(session.comunicacao)}</p>
    </div>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">5. Fit Cultural, Instrumentos &amp; Referências</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:24px;">
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Aderência Cultural:</strong> ${escapeHtml(session.aderenciaCultural)}</p>
    <p style="margin:0 0 10px 0; color:#334155; line-height:1.6;"><strong>Ferramentas e Avaliações Aplicadas:</strong> ${escapeHtml(session.testes)}</p>
    <p style="margin:0; color:#334155; line-height:1.6;"><strong>Referências Profissionais:</strong> ${escapeHtml(session.referencias)}</p>
  </div>

  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">6. Pontos de Atenção &amp; Recomendação Final</h2>
  <div style="background:#fffbeb; border:1px solid #fef3c7; border-radius:10px; padding:16px 20px; margin-bottom:20px;">
    <strong style="color:#92400e; font-size:13px; display:block; margin-bottom:6px;">Pontos de Desenvolvimento e Atenção:</strong>
    <p style="margin:0; color:#78350f; font-size:13px; line-height:1.5;">${escapeHtml(session.pontosDesenvolvimento)}</p>
  </div>

  <div style="background: #ffffff; border: 2px solid ${recColor}; border-radius: 14px; padding: 24px; margin-bottom: 28px; box-shadow: 0 4px 12px rgba(0,0,0,0.04);">
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
      <span style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:#64748b;">Parecer Sintético da Banca</span>
      <span style="background:${recColor}; color:#ffffff; padding:6px 18px; border-radius:9999px; font-size:13px; font-weight:700;">${escapeHtml(recomendacao)}</span>
    </div>
    <p style="margin:0 0 10px 0; color:#1e293b; font-size:14px; line-height:1.6;">
      <strong>Parecer Técnico:</strong> O candidato apresentou respostas coerentes com as exigências da função, indicando repertório adequado para o nível avaliado e aderência aos requisitos da vaga.
    </p>
    <p style="margin:0; color:#475569; font-size:13px; line-height:1.6;">
      <strong>Encaminhamento:</strong> Recomenda-se prosseguimento no fluxo seletivo com validação final do gestor requisitante e alinhamento do plano de integração.
    </p>
  </div>

  <!-- ASSINATURAS E VALIDAÇÃO EM 3 CARDS -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:20px;">Validação e Assinaturas</h2>
  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:18px; margin-top:24px; margin-bottom:36px;">
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(responsavel)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Responsável Técnico / RH</span>
    </div>
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(validacaoGestor)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Gestor Imediato / Liderança</span>
    </div>
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(aprovacaoFinalRh)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Aprovação Final / Diretoria</span>
    </div>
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

export function generateParecer(session: ParecerSession): string {
  if (session.nivelVaga === "gerencial" || session.nivelVaga === "estrategico") {
    return buildGerencialParecer(session);
  }

  return buildFallbackParecer(session);
}

export async function runParecerStep(params: {
  session: ParecerSession;
  answer?: string;
  currentField?: ParecerField;
}): Promise<{
  session: ParecerSession;
  reply: string;
  nextField?: ParecerField;
  done: boolean;
  reportMarkdown?: string | null;
}> {
  let session = params.session;

  if (params.answer && params.currentField) {
    session = applyParecerAnswer(session, params.currentField, params.answer);
  }

  if (!isParecerReady(session)) {
    const next = getNextParecerStep(session);

    if (!next) {
      return {
        session,
        reply: "Não foi possível determinar a próxima pergunta.",
        done: false,
        reportMarkdown: null,
      };
    }

    return {
      session,
      reply: next.question,
      nextField: next.field,
      done: false,
      reportMarkdown: null,
    };
  }

  const parecer = await generateParecer(session);

  return {
    session: {
      ...session,
      status: "completed",
      reportStatus: "generated",
      reportMarkdown: parecer,
    },
    reply: "Parecer técnico concluído com sucesso.",
    done: true,
    reportMarkdown: parecer,
  };
}
