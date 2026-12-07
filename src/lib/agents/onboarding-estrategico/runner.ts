import type { OnboardingSession } from "./flow";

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
    .trim();

  if (!text) return "";
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) {
    text += ".";
  }
  return text;
}

function normalizeLine(value: string): string {
  return normalizeSentence(value).replace(/[.!?]$/, "");
}

function splitList(text?: string): string[] {
  return String(text ?? "")
    .split(/\n|;|,/)
    .map((item) => item.replace(/^\d+[\).\-\s]*/, "").trim())
    .filter(Boolean)
    .map(normalizeLine);
}

function unique(items: string[]): string[] {
  return [...new Set(items)];
}

function parseDurationInfo(tempo?: string) {
  let raw = String(tempo ?? "").toLowerCase().trim();

  // Convert written word numbers to digits
  const wordMap: Record<string, string> = {
    "um": "1", "uma": "1", "dois": "2", "duas": "2",
    "três": "3", "tres": "3", "quatro": "4", "cinco": "5",
    "seis": "6", "sete": "7", "oito": "8", "nove": "9", "dez": "10"
  };
  for (const [word, digit] of Object.entries(wordMap)) {
    raw = raw.replace(new RegExp(`\\b${word}\\b`, "gi"), digit);
  }

  let morningHours = 0;
  let afternoonHours = 0;

  // Patterns for morning:
  // "3 horas de manhã", "3h manha", "3 de manha", "3 na manha", "manha: 3h"
  const morningMatch = raw.match(/(\d+)\s*(?:h|hora|horas)?\s*(?:de\s+|da\s+|na\s+|pela\s+|no\s+per[ií]odo\s+da\s+)?manh[ãa]/i)
    || raw.match(/manh[ãa][:\s]+(\d+)\s*(?:h|hora|horas)?/i);

  // Patterns for afternoon:
  // "3 horas da tarde", "3h a tarde", "3 à tarde", "3 de tarde", "3 tarde", "tarde: 3h"
  const afternoonMatch = raw.match(/(\d+)\s*(?:h|hora|horas)?\s*(?:à|a|de|da|na|pela|no\s+per[ií]odo\s+da)?\s*tarde/i)
    || raw.match(/tarde[:\s]+(\d+)\s*(?:h|hora|horas)?/i);

  if (morningMatch) {
    morningHours = parseInt(morningMatch[1], 10) || 0;
  }
  if (afternoonMatch) {
    afternoonHours = parseInt(afternoonMatch[1], 10) || 0;
  }

  // If text mentions both "manhã" and "tarde" but didn't extract one of them, check if a single number was given for both or split total
  const mentionsMorning = /manh[ãa]/i.test(raw);
  const mentionsAfternoon = /tarde/i.test(raw);

  if (mentionsMorning && mentionsAfternoon) {
    if (morningHours > 0 && afternoonHours === 0) {
      afternoonHours = morningHours;
    } else if (afternoonHours > 0 && morningHours === 0) {
      morningHours = afternoonHours;
    }
  }

  if (morningHours === 0 && afternoonHours === 0) {
    const generalMatch = raw.match(/(\d+)\s*(?:h|hora|horas)/i);
    const total = generalMatch ? parseInt(generalMatch[1], 10) : 6;
    if (total >= 4) {
      morningHours = Math.ceil(total / 2);
      afternoonHours = Math.floor(total / 2);
    } else {
      morningHours = total;
      afternoonHours = 0;
    }
  }

  const totalHours = morningHours + afternoonHours || 6;
  const morningText = morningHours > 0 ? `${morningHours} ${morningHours === 1 ? "hora" : "horas"}` : null;
  const afternoonText = afternoonHours > 0 ? `${afternoonHours} ${afternoonHours === 1 ? "hora" : "horas"}` : null;

  let display = `${totalHours} horas`;
  if (morningText && afternoonText) {
    display = `${totalHours} horas (Manhã: ${morningText} | Tarde: ${afternoonText})`;
  } else if (morningText) {
    display = `${morningText} de manhã`;
  } else if (afternoonText) {
    display = `${afternoonText} à tarde`;
  }

  return {
    totalHours,
    morningHours,
    afternoonHours,
    display,
    morningText,
    afternoonText,
  };
}

export function buildOnboardingReport(session: OnboardingSession): string {
  const dateStr = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const duration = parseDurationInfo(session.tempoIntegracao);
  const quantidade = normalizeLine(session.quantidadeColaboradores ?? "Não informado");
  const nivel = normalizeLine(session.nivelHierarquico ?? "Não informado");
  const departamentosList = unique(splitList(session.departamentos));
  const departamentosStr = departamentosList.length ? departamentosList.join(", ") : "Geral / Não informado";
  const facilitadores = normalizeLine(session.facilitadoresDisponiveis ?? "Coordenador / Facilitador de Integração");
  const missao = normalizeSentence(session.missaoEmpresa ?? "Não informada");
  const visao = normalizeSentence(session.visaoEmpresa ?? "Não informada");
  const valoresList = unique(splitList(session.valoresEmpresa));
  const temasList = unique(splitList(session.temasDepartamentos));
  const documentosList = unique(splitList(session.documentosBase));
  const sistemasList = unique(splitList(session.sistemasApresentados)).filter(
    (s) => !["nenhum", "nao", "não", "não haverá", "nao havera"].includes(s.toLowerCase())
  );

  const hasComercialOuVendas = departamentosList.some((dep) => /comercial|vendas|venda/i.test(dep));
  const hasAtendimento = departamentosList.some((dep) => /atendimento|suporte|cliente|relacionamento/i.test(dep));
  const hasAdministrativo = departamentosList.some((dep) => /administr|adm|financeir|contab/i.test(dep));

  // Build Schedule Table Items
  type ScheduleRow = {
    horario: string;
    atividade: string;
    responsavel: string;
    isHeader?: boolean;
  };

  const scheduleRows: ScheduleRow[] = [];

  // Morning Block
  scheduleRows.push({
    horario: "MANHÃ",
    atividade: `Período da Manhã (${duration.morningText || "3 horas"})`,
    responsavel: facilitadores,
    isHeader: true,
  });

  scheduleRows.push({
    horario: "08h00–08h15",
    atividade: "Boas-vindas institucionais + Apresentação de Missão, Visão e Valores",
    responsavel: facilitadores,
  });

  scheduleRows.push({
    horario: "08h15–08h20",
    atividade: "Vídeo Institucional: Boas-vindas da Liderança / CEO",
    responsavel: facilitadores,
  });

  if (hasAtendimento || (!hasComercialOuVendas && !hasAdministrativo)) {
    scheduleRows.push({
      horario: "08h20–09h00",
      atividade: "Módulo Atendimento: Jornada do Cliente / Aluno & Encantamento",
      responsavel: facilitadores,
    });
    scheduleRows.push({
      horario: "09h00–09h45",
      atividade: "Comunicação Eficaz: Escuta Ativa, Empatia e Resolução de Problemas",
      responsavel: facilitadores,
    });
    scheduleRows.push({
      horario: "09h45–10h30",
      atividade: "Gestão de Objeções: Técnica LAER (Listar, Acolher, Explicar, Resolver)",
      responsavel: facilitadores,
    });
  }

  if (hasComercialOuVendas) {
    scheduleRows.push({
      horario: "10h30–10h45",
      atividade: "Pausa rápida / Coffee Break",
      responsavel: "—",
    });
    scheduleRows.push({
      horario: "10h45–11h30",
      atividade: "Módulo Vendas: Venda Consultiva (Método SPIN Selling)",
      responsavel: facilitadores,
    });
    scheduleRows.push({
      horario: "11h30–12h00",
      atividade: "Gatilhos Mentais e Argumentação Estratégica na Decisão de Compra",
      responsavel: facilitadores,
    });
  } else if (!hasAtendimento) {
    scheduleRows.push({
      horario: "09h00–10h30",
      atividade: `Módulo Departamental: Rotinas e Processos Chave (${temasList.slice(0, 3).join(", ") || departamentosStr})`,
      responsavel: facilitadores,
    });
    scheduleRows.push({
      horario: "10h30–11h45",
      atividade: "Boas Práticas de Trabalho, Qualidade e Fluxos Internos",
      responsavel: facilitadores,
    });
    scheduleRows.push({
      horario: "11h45–12h00",
      atividade: "Síntese do Período da Manhã e Alinhamento de Aprendizados",
      responsavel: facilitadores,
    });
  }

  // Afternoon Block (if duration has afternoon or >= 4 hours)
  if (duration.afternoonHours > 0 || duration.totalHours >= 4) {
    scheduleRows.push({
      horario: "12h00–13h00",
      atividade: "Intervalo de Almoço",
      responsavel: "—",
    });

    scheduleRows.push({
      horario: "TARDE",
      atividade: `Período da Tarde (${duration.afternoonText || "3 horas"})`,
      responsavel: facilitadores,
      isHeader: true,
    });

    if (hasComercialOuVendas || hasAtendimento) {
      scheduleRows.push({
        horario: "13h00–13h45",
        atividade: "Prática de Fechamento, Apresentação de Valor com Âncoras e Tratamento de Objeções",
        responsavel: facilitadores,
      });
      scheduleRows.push({
        horario: "13h45–14h30",
        atividade: "Integração Interdepartamental: Vendas + Atendimento na Jornada Completa do Cliente",
        responsavel: facilitadores,
      });
    } else {
      scheduleRows.push({
        horario: "13h00–14h00",
        atividade: "Aplicação Prática Orientada e Simulação de Rotinas Operacionais",
        responsavel: facilitadores,
      });
      scheduleRows.push({
        horario: "14h00–14h30",
        atividade: "Fluxos de Comunicação e Resolução de Demandas",
        responsavel: facilitadores,
      });
    }

    if (sistemasList.length > 0) {
      scheduleRows.push({
        horario: "14h30–15h00",
        atividade: `Treinamento e Prática de Sistemas: ${sistemasList.join(", ")}`,
        responsavel: facilitadores,
      });
    }

    scheduleRows.push({
      horario: "15h00–15h30",
      atividade: `Apresentação dos Documentos Oficiais e Manuais: ${documentosList.join(", ") || "Código de Conduta e Manuais"}`,
      responsavel: facilitadores,
    });

    scheduleRows.push({
      horario: "15h30–16h00",
      atividade: "Fechamento da Integração, Esclarecimento de Dúvidas, Próximos Passos e Avaliação",
      responsavel: facilitadores,
    });
  } else {
    scheduleRows.push({
      horario: "12h00–12h30",
      atividade: "Fechamento da Integração, Documentação de Apoio e Próximos Passos",
      responsavel: facilitadores,
    });
  }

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
  .onboarding-table-wrapper {
    overflow-x: auto;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    margin-bottom: 24px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  }
  .onboarding-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    text-align: left;
  }
  .onboarding-table th {
    background-color: #f8fafc !important;
    color: #475569;
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 12px 16px;
    border-bottom: 1px solid #e2e8f0;
  }
  .onboarding-table td {
    padding: 12px 16px;
    border-bottom: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: top;
    line-height: 1.5;
  }
  .onboarding-table tr:last-child td {
    border-bottom: none;
  }
  .onboarding-table tr:nth-child(even):not(.header-row) td {
    background-color: #fafbfd;
  }
</style>

<section style="background:#ffffff; border-radius:16px; padding:32px; color:#334155; margin-bottom:24px; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">

  <!-- CAPA / CABEÇALHO DO RELATÓRIO -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important; border-radius: 16px; padding: 36px 28px; color: #ffffff !important; text-align: center; margin-bottom: 24px; box-shadow: 0 8px 20px rgba(15,23,42,0.12); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2.5px; color: #94a3b8 !important; margin: 0 0 10px; font-weight:700; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Onboarding Estratégico &amp; Integração Corporativa</p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 8px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Roteiro de Integração Personalizado</h1>
    <p style="font-size: 14px; color: #cbd5e1 !important; margin: 0 0 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Público: ${escapeHtml(nivel)} (${escapeHtml(quantidade)} participantes) • Departamentos: ${escapeHtml(departamentosStr)} • Gerado em ${dateStr}</p>
    <div style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; padding: 8px 26px; border-radius: 9999px; font-size: 14px; font-weight: 700; letter-spacing: 0.3px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Programa Oficial de Ramp-up &amp; Integração
    </div>
  </div>

  <!-- AVISO DE CONFIDENCIALIDADE -->
  <div style="background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 0 8px 8px 0; padding: 12px 18px; margin-bottom: 24px; font-size: 13px; color: #1e40af; line-height: 1.5;">
    <strong>Diretriz Estratégica de Integração:</strong> Este roteiro consolida o programa imersivo de integração corporativa, alinhando cultura, processos departamentais, sistemas e expectativas de entrega para acelerar a curva de maturidade dos novos colaboradores.
  </div>

  <!-- METADADOS E IDENTIFICAÇÃO DO PROGRAMA -->
  <div style="background:#f8fafc !important; border:1px solid #e2e8f0; border-radius:14px; padding:22px; margin-bottom:28px; display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:16px; box-shadow:0 1px 3px rgba(0,0,0,0.02); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Público-Alvo</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(nivel)} (${escapeHtml(quantidade)} pessoas)</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Departamentos Alvo</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(departamentosStr)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Duração do Programa</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(duration.display)}</strong></div>
    <div><span style="font-size:11px; text-transform:uppercase; letter-spacing:0.5px; color:#64748b; font-weight:600; display:block; margin-bottom:3px;">Facilitadores Responsáveis</span><strong style="color:#0f172a; font-size:15px;">${escapeHtml(facilitadores)}</strong></div>
  </div>

  <!-- CALLOUT DE METODOLOGIA STACKER -->
  <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 22px; margin-bottom: 28px; display: flex; align-items: flex-start; gap: 14px;">
    <div style="font-size: 22px; line-height: 1;">🚀</div>
    <div style="font-size: 13px; color: #166534; line-height: 1.6;">
      <strong style="display: block; font-size: 14px; margin-bottom: 4px; color: #14532d;">Metodologia Stacker de Onboarding Estratégico &amp; Ramp-up Acelerado</strong>
      O programa foi desenhado com base no tripé de retenção precoce: <em>Aculturação</em> (pertencimento e propósito), <em>Capacitação Funcional</em> (ferramentas e rotinas) e <em>Conexão Social</em> (alinhamento de expectativas com liderança e pares), reduzindo em até 40% a rotatividade nos primeiros 90 dias.
    </div>
  </div>

  <!-- SEÇÃO 1: ALINHAMENTO CULTURAL -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">1. Alinhamento Cultural &amp; Identidade Institucional</h2>
  <p style="margin:0 0 16px 0; color:#64748b; font-size:13px;">Apresentação dos pilares estratégicos e da identidade da empresa para os novos colaboradores:</p>

  <div style="display:flex; flex-direction:column; gap:14px; margin-bottom:28px;">
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 8px 0; text-transform:uppercase; letter-spacing:0.3px;">08h00–08h15 • Boas-Vindas &amp; Abertura Institucional</h3>
      <p style="margin:0 0 10px 0; font-size:13px; color:#64748b;"><strong>Facilitador(es):</strong> ${escapeHtml(facilitadores)}</p>
      <ul style="margin:0 0 0 18px; padding:0; font-size:13px; color:#334155; line-height:1.6;">
        <li>Recepção e acolhimento dos ${escapeHtml(quantidade)} novos colaboradores.</li>
        <li>Apresentação dos facilitadores e agenda integrada do dia.</li>
        <li><strong>Missão:</strong> “${escapeHtml(missao.replace(/[.!?]$/, ""))}”</li>
        <li><strong>Visão:</strong> “${escapeHtml(visao.replace(/[.!?]$/, ""))}”</li>
        <li><strong>Valores:</strong> ${valoresList.length ? valoresList.join(", ") : "Valores organizacionais da empresa"}.</li>
      </ul>
    </div>

    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 8px 0; text-transform:uppercase; letter-spacing:0.3px;">08h15–08h20 • Vídeo Institucional de Boas-Vindas</h3>
      <p style="margin:0; font-size:13px; color:#334155; line-height:1.6;">Exibição de vídeo oficial com mensagem da diretoria/CEO, contextualizando a história, conquistas e visão de futuro da empresa.</p>
    </div>
  </div>

  <!-- SEÇÃO 2: MÓDULOS DE CONTEÚDO E DEPARTAMENTOS -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">2. Módulos de Conteúdo &amp; Capacitação Departamental</h2>
  <p style="margin:0 0 16px 0; color:#64748b; font-size:13px;">Treinamento prático estruturado conforme os departamentos e temas priorizados:</p>

  <div style="display:flex; flex-direction:column; gap:16px; margin-bottom:28px;">
    ${
      hasAtendimento || (!hasComercialOuVendas && !hasAdministrativo)
        ? `
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:22px;">
            <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0 0 14px 0; text-transform:uppercase; letter-spacing:0.3px;">Módulo de Atendimento &amp; Experiência do Cliente</h3>
            <div style="display:flex; flex-direction:column; gap:14px; font-size:13px; color:#334155;">
              <div>
                <strong style="color:#0f172a; font-size:13px;">Jornada do Cliente / Aluno:</strong>
                <p style="margin:4px 0 0 0; line-height:1.6;">Apresentação dos 5 passos essenciais: <em>Atração ➔ Interesse ➔ Matrícula/Compra ➔ Experiência ➔ Indicação</em>. Mensagem central: <strong>Cada contato é uma oportunidade de encantar.</strong></p>
              </div>
              <div>
                <strong style="color:#0f172a; font-size:13px;">Escuta Ativa e Empatia:</strong>
                <p style="margin:4px 0 0 0; line-height:1.6;">Metodologia: <em>Ouvir ➔ Validar ➔ Perguntar ➔ Resolver</em>. Foco em clareza, paciência e eliminação de ruídos de comunicação.</p>
              </div>
              <div>
                <strong style="color:#0f172a; font-size:13px;">Gestão de Objeções (Técnica LAER):</strong>
                <p style="margin:4px 0 0 0; line-height:1.6;">Estrutura: <em>Listar ➔ Acolher ➔ Explicar ➔ Resolver</em>. Transformando dúvidas em segurança e fidelização.</p>
              </div>
            </div>
          </div>
        `
        : ""
    }

    ${
      hasComercialOuVendas
        ? `
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:22px;">
            <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0 0 14px 0; text-transform:uppercase; letter-spacing:0.3px;">Módulo de Vendas &amp; Abordagem Consultiva</h3>
            <div style="display:flex; flex-direction:column; gap:14px; font-size:13px; color:#334155;">
              <div>
                <strong style="color:#0f172a; font-size:13px;">Venda Consultiva (Método SPIN):</strong>
                <p style="margin:4px 0 0 0; line-height:1.6;">Diagnóstico estruturado: <em>Situação ➔ Problema ➔ Implicação ➔ Necessidade de Solução</em>. Atuando como consultor de confiança e gerador de valor.</p>
              </div>
              <div>
                <strong style="color:#0f172a; font-size:13px;">Gatilhos Mentais e Decisão de Compra:</strong>
                <p style="margin:4px 0 0 0; line-height:1.6;">Aplicação ética dos pilares: <em>Urgência, Escassez, Prova Social e Autoridade</em> para acelerar a decisão do cliente.</p>
              </div>
              <div>
                <strong style="color:#0f172a; font-size:13px;">Apresentação de Preço e Fechamento:</strong>
                <p style="margin:4px 0 0 0; line-height:1.6;">Ancoragem de valor, fechamento alternativo (“Segunda ou quarta?”) e reversão de hesitações.</p>
              </div>
            </div>
          </div>
        `
        : ""
    }

    ${
      temasList.length && !hasComercialOuVendas && !hasAtendimento
        ? `
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:22px;">
            <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0 0 14px 0; text-transform:uppercase; letter-spacing:0.3px;">Temas Específicos Priorizados</h3>
            <ul style="margin:0 0 0 18px; padding:0; font-size:13px; color:#334155; line-height:1.6;">
              ${temasList.map((tema) => `<li>${escapeHtml(tema)}</li>`).join("")}
            </ul>
          </div>
        `
        : ""
    }
  </div>

  <!-- SEÇÃO 3: DOCUMENTAÇÃO DE APOIO & SISTEMAS -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">3. Documentação de Apoio &amp; Sistemas</h2>
  
  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:20px; margin-bottom:28px;">
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px;">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 12px 0; border-bottom:1px solid #e2e8f0; padding-bottom:6px; text-transform:uppercase; letter-spacing:0.3px;">Documentos e Manuais Oficiais</h3>
      <ul style="margin:0 0 0 18px; padding:0; font-size:13px; color:#334155; line-height:1.6;">
        ${
          documentosList.length
            ? documentosList.map((doc) => `<li><strong>${escapeHtml(doc)}</strong></li>`).join("")
            : "<li>Código de Conduta do Colaborador</li><li>Manual de Integração Institucional</li>"
        }
      </ul>
    </div>

    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px;">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 12px 0; border-bottom:1px solid #e2e8f0; padding-bottom:6px; text-transform:uppercase; letter-spacing:0.3px;">Apresentação e Acesso a Sistemas</h3>
      <p style="margin:0; font-size:13px; color:#334155; line-height:1.6;">
        ${
          sistemasList.length
            ? `Serão apresentados e treinados os seguintes sistemas: <strong>${escapeHtml(sistemasList.join(", "))}</strong>.`
            : "Não haverá apresentação de sistemas operacionais específicos durante esta integração presencial."
        }
      </p>
    </div>
  </div>

  <!-- SEÇÃO 4: CRONOGRAMA INTEGRADO -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">4. Cronograma Integrado Horário a Horário</h2>
  <p style="margin:0 0 16px 0; color:#64748b; font-size:13px;">Planejamento detalhado das atividades, horários e facilitadores responsáveis:</p>

  <div class="onboarding-table-wrapper">
    <table class="onboarding-table">
      <thead>
        <tr>
          <th style="width: 140px;">Horário</th>
          <th>Atividade / Módulo</th>
          <th style="width: 220px;">Responsável</th>
        </tr>
      </thead>
      <tbody>
        ${scheduleRows
          .map((row) => {
            if (row.isHeader) {
              return `
                <tr class="header-row" style="background:#f1f5f9;">
                  <td colspan="3" style="padding:10px 14px; font-weight:800; color:#0f172a; font-size:12px; text-transform:uppercase; letter-spacing:0.5px; border-top:1px solid #cbd5e1; border-bottom:1px solid #cbd5e1;">
                    ${escapeHtml(row.atividade)}
                  </td>
                </tr>
              `;
            }
            return `
              <tr>
                <td><strong style="color:#0284c7; font-size:12px;">${escapeHtml(row.horario)}</strong></td>
                <td>${escapeHtml(row.atividade)}</td>
                <td>${escapeHtml(row.responsavel)}</td>
              </tr>
            `;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <!-- SEÇÃO 5: SÍNTESE DE RESULTADOS ESPERADOS -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:18px;">5. Resultados Esperados ao Final da Integração</h2>
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:22px; margin-bottom:32px;">
    <p style="margin:0 0 12px 0; color:#0f172a; font-weight:700; font-size:14px;">Ao final deste programa, os novos colaboradores estarão preparados para:</p>
    <ul style="margin:0 0 0 18px; padding:0; font-size:13px; color:#334155; line-height:1.7;">
      <li>Compreender e vivenciar no dia a dia a <strong>Missão, Visão e Valores</strong> da empresa;</li>
      <li>Executar suas atividades com clareza quanto ao papel do seu departamento na jornada do cliente;</li>
      <li>Aplicar os padrões de qualidade, comunicação transparente e respeito às normas internas;</li>
      <li>Consultar e utilizar os manuais e documentações oficiais da organização (${documentosList.join(", ") || "Código de Conduta e Manuais"});</li>
      <li>Atuar com alinhamento operacional, integração com os colegas de equipe e foco em excelência de entrega.</li>
    </ul>
  </div>

  <!-- ASSINATURAS E VALIDAÇÃO EM 3 CARDS -->
  <h2 style="font-size:16px; font-weight:700; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:20px;">Validação e Assinaturas</h2>
  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:18px; margin-top:24px; margin-bottom:36px;">
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(facilitadores)}</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Facilitador / Coordenador de Integração</span>
    </div>
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">Liderança Departamental</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Gestor Imediato / Área Solicitante</span>
    </div>
    <div style="border:1px solid #e2e8f0; border-radius:12px; padding:18px; background:#f8fafc; text-align:center;">
      <div style="border-bottom:1px dashed #cbd5e1; height:32px; margin-bottom:12px;"></div>
      <strong style="display:block; font-size:13px; color:#0f172a;">Gente &amp; Gestão / DHO</strong>
      <span style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Aprovação Institucional</span>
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
