import type { PdiSession } from "./flow";

function escapeHtml(value: string) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeSentence(value: string) {
  let text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!text) return "";
  text = text.charAt(0).toUpperCase() + text.slice(1);
  if (!/[.!?]$/.test(text)) text += ".";
  return text;
}

function normalizeItem(value: string) {
  return normalizeSentence(value).replace(/[.!?]$/, "");
}

function splitItems(text?: string) {
  return String(text ?? "")
    .split(/\n|;|,/)
    .map((item) => item.replace(/^\d+[\).\-\s]*/, "").trim())
    .filter(Boolean)
    .map(normalizeItem);
}

function unique(items: string[]) {
  return [...new Set(items)];
}

function parsePrazoToMonths(prazo?: string) {
  const text = String(prazo ?? "").toLowerCase();
  const num = Number((text.match(/\d+/) || [0])[0]);

  if (!num) return 6;
  if (/ano/.test(text)) return num * 12;
  if (/m[eê]s/.test(text)) return num;
  return num;
}

function prazoDistribuido(totalMeses: number, indice: number, totalObjetivos: number) {
  if (totalObjetivos <= 1) return `${totalMeses} meses`;
  const passo = Math.max(1, Math.round((totalMeses / totalObjetivos) * (indice + 1)));
  return `${passo} meses`;
}

function objectiveForGap(gap: string, prazo: string) {
  const lower = gap.toLowerCase();

  if (/contabil|financeir/.test(lower)) {
    return {
      meta: "Desenvolver conhecimentos básicos em contabilidade aplicados à rotina de trabalho",
      indicador: "Conclusão de curso + aplicação prática em controles ou análises simples",
      recurso: "Curso online de contabilidade básica, planilhas, apoio do gestor",
    };
  }

  if (/projeto|trello|asana|notion|kanban|scrum/.test(lower)) {
    return {
      meta: "Aprender a utilizar ferramentas de gestão de projetos e aplicá-las em demandas reais",
      indicador: "Gerenciar pelo menos 1 projeto interno ou rotina estruturada",
      recurso: "Trello, Asana, Notion, materiais práticos e acompanhamento do gestor",
    };
  }

  if (/canva|photoshop|edição|edicao|imagem|visual/.test(lower)) {
    return {
      meta: "Adquirir habilidades básicas de edição e produção de materiais visuais",
      indicador: "Criar materiais internos ou apresentações com uso prático da ferramenta",
      recurso: "Canva, tutoriais, curso básico e prática com demandas internas",
    };
  }

  if (/lideran|coordena|gest[aã]o de pessoas|gestão de pessoas|influ[eê]ncia/.test(lower)) {
    return {
      meta: "Desenvolver competências de liderança e coordenação alinhadas ao cargo almejado",
      indicador: "Conduzir pequenas iniciativas, reuniões ou acompanhamentos com apoio da liderança",
      recurso: "Mentoria com gestor, leitura guiada, feedback estruturado e prática supervisionada",
    };
  }

  if (/comunica|apresenta/.test(lower)) {
    return {
      meta: "Aprimorar a comunicação profissional para contextos de alinhamento, apresentação e liderança",
      indicador: "Realizar apresentações ou alinhamentos com maior clareza e consistência",
      recurso: "Treinamentos práticos, feedback do gestor e exercícios de comunicação",
    };
  }

  return {
    meta: `Desenvolver a competência: ${gap}`,
    indicador: `Evidenciar evolução prática na competência "${gap}" dentro do período definido`,
    recurso: "Curso, prática no trabalho, apoio do gestor e acompanhamento periódico",
  };
}

function actionForGap(gap: string) {
  const lower = gap.toLowerCase();

  if (/contabil|financeir/.test(lower)) {
    return {
      acao: "Realizar curso introdutório e praticar controles financeiros ou contábeis simples",
      recursos: "Cursos online, planilhas, acompanhamento do gestor",
    };
  }

  if (/projeto|trello|asana|notion|kanban|scrum/.test(lower)) {
    return {
      acao: "Estudar ferramenta de gestão de projetos e aplicar em uma demanda real",
      recursos: "Trello / Asana / Notion, tutoriais e apoio do gestor",
    };
  }

  if (/canva|photoshop|edição|edicao|imagem|visual/.test(lower)) {
    return {
      acao: "Fazer curso básico e criar materiais internos com uso prático da ferramenta",
      recursos: "Canva / Photoshop básico, vídeos e prática guiada",
    };
  }

  if (/lideran|coordena|gest[aã]o de pessoas|gestão de pessoas/.test(lower)) {
    return {
      acao: "Assumir pequenas frentes de coordenação com feedback estruturado",
      recursos: "Mentoria do gestor, reuniões de alinhamento, feedback contínuo",
    };
  }

  return {
    acao: `Executar ações práticas para desenvolver "${gap}"`,
    recursos: "Curso, prática no trabalho e apoio do gestor",
  };
}

function recommendedResources(gap: string) {
  const lower = gap.toLowerCase();

  if (/contabil|financeir/.test(lower)) {
    return ["Contabilidade básica para não contadores", "Planilhas financeiras", "Mentoria com gestor"];
  }

  if (/projeto|trello|asana|notion|kanban|scrum/.test(lower)) {
    return ["Trello / Asana / Notion", "Curso de gestão de projetos", "Aplicação em projeto interno"];
  }

  if (/canva|photoshop|edição|edicao|imagem|visual/.test(lower)) {
    return ["Canva", "Curso básico de design", "Tutoriais práticos"];
  }

  if (/lideran|coordena|gest[aã]o de pessoas|gestão de pessoas/.test(lower)) {
    return ["Mentoria com gestor", "Conteúdo sobre liderança", "Projetos interdepartamentais"];
  }

  return ["Curso técnico", "Prática guiada", "Feedback contínuo"];
}

export function buildPdiReport(session: PdiSession) {
  const nome = normalizeItem(session.colaboradorNome ?? "Colaborador");
  const cargoAtual = normalizeItem(session.cargoAtual ?? "Não informado");
  const cargoDesejado = normalizeItem(session.cargoDesejado ?? "Não informado");
  const prazo = normalizeItem(session.prazoEstimado ?? "Não informado");
  const totalMeses = parsePrazoToMonths(session.prazoEstimado);

  const fortes = unique(splitItems(session.competenciasFortes));
  const gaps = unique(splitItems(session.competenciasDesenvolver));

  const objectives = gaps.map((gap, idx) => {
    const base = objectiveForGap(gap, prazo);
    return {
      gap,
      meta: base.meta,
      prazo: prazoDistribuido(totalMeses, idx, Math.max(gaps.length, 1)),
      indicador: base.indicador,
      recurso: base.recurso,
    };
  });

  const actionPlan = gaps.map((gap, idx) => {
    const act = actionForGap(gap);
    return {
      acao: act.acao,
      recursos: act.recursos,
      prazo: prazoDistribuido(totalMeses, idx, Math.max(gaps.length, 1)),
      responsavel: `${nome} + gestor`,
    };
  });

  const recursos = unique(gaps.flatMap(recommendedResources));

  const strengthsHtml = fortes.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const gapsHtml = gaps.map((item) => `<li>${escapeHtml(item)}</li>`).join("");

  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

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
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      METODOLOGIA SMART &amp; MODELO 70-20-10 • DESENVOLVIMENTO DE TALENTOS
    </p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 6px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Plano de Desenvolvimento Individual (PDI)
    </h1>
    <p style="font-size: 18px; font-weight: 600; color: #38bdf8 !important; margin: 0 0 16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      ${escapeHtml(nome)}
    </p>
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; font-size: 12px; font-weight: 700; padding: 4px 14px; border-radius: 20px; letter-spacing: 0.5px; text-transform: uppercase; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
        Plano Estruturado de Carreira
      </span>
    </div>
    <p style="font-size: 13px; color: #cbd5e1 !important; margin: 0; font-weight: 400; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Emitido em ${dataAtual} • Stacker Corporate Assessment
    </p>
  </div>

  <!-- CONTEXTO E METODOLOGIA -->
  <div style="background: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 8px; padding: 16px 20px; margin-bottom: 28px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #0369a1; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <strong>Diretriz Metodológica:</strong> Este PDI alinha o crescimento profissional de <strong>${escapeHtml(nome)}</strong> ao modelo de desenvolvimento <strong>70-20-10</strong> (70% em desafios práticos na rotina, 20% em trocas, mentorias e feedback, e 10% em aprendizado formal), com metas no padrão <strong>SMART</strong> (específicas, mensuráveis, atingíveis, relevantes e temporais).
    </p>
  </div>

  <!-- QUADRO DE METADADOS / KPIS EXECUTIVOS -->
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 32px;">
    
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Colaborador</p>
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0; word-break: break-word;">${escapeHtml(nome)}</p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Cargo Atual</p>
      <p style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0; word-break: break-word;">${escapeHtml(cargoAtual)}</p>
    </div>

    <div style="background: #eff6ff; border: 2px solid #0284c7; border-radius: 10px; padding: 14px 16px; text-align: center; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; color: #0284c7; margin: 0 0 4px; font-weight: 700;">Cargo Almejado</p>
      <p style="font-size: 15px; font-weight: 800; color: #0284c7; margin: 0; word-break: break-word;">${escapeHtml(cargoDesejado)}</p>
      <span style="font-size: 11px; color: #0369a1; font-weight: 600;">objetivo de transição</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Prazo do Plano</p>
      <p style="font-size: 16px; font-weight: 800; color: #0f172a; margin: 0;">${escapeHtml(prazo)}</p>
      <span style="font-size: 11px; color: #64748b;">${totalMeses} meses estimados</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Gaps Mapeados</p>
      <p style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0;">${gaps.length}</p>
      <span style="font-size: 11px; color: #64748b;">competências-chave</span>
    </div>

  </div>

  <!-- SEÇÃO 1: ANÁLISE DAS COMPETÊNCIAS -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    1. Análise das Competências
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Diagnóstico do perfil atual em relação à prontidão para o novo nível de responsabilidade.
  </p>

  <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">
    ${escapeHtml(nome)} atualmente ocupa o cargo de <strong>${escapeHtml(cargoAtual)}</strong> e demonstra competências relevantes para sua atuação atual.
  </p>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 20px;">
    
    <!-- CARD: COMPETÊNCIAS FORTES -->
    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #10b981; border-radius: 10px; padding: 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #166534; margin: 0 0 4px; letter-spacing: 0.5px;">Forças Estabelecidas</p>
      <h3 style="font-size: 15px; font-weight: 700; color: #14532d; margin: 0 0 12px;">Competências Fortes Identificadas</h3>
      <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #166534; line-height: 1.8;">
        ${strengthsHtml}
      </ul>
    </div>

    <!-- CARD: COMPETÊNCIAS A DESENVOLVER -->
    <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 10px; padding: 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #92400e; margin: 0 0 4px; letter-spacing: 0.5px;">Focos de Crescimento</p>
      <h3 style="font-size: 15px; font-weight: 700; color: #78350f; margin: 0 0 12px;">Competências a Desenvolver (Gaps)</h3>
      <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #92400e; line-height: 1.8;">
        ${gapsHtml}
      </ul>
    </div>

  </div>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px; margin-bottom: 28px;">
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #334155;">
      Comparando o perfil atual com as exigências típicas do cargo de <strong>${escapeHtml(cargoDesejado)}</strong>, há necessidade de evolução técnica e comportamental para ampliar prontidão, autonomia e capacidade de entrega em um novo nível de responsabilidade.
    </p>
  </div>

  <!-- SEÇÃO 2: OBJETIVOS DE DESENVOLVIMENTO (SMART) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    2. Objetivos de Desenvolvimento (SMART)
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Metas claras e mensuráveis estruturadas para cada competência priorizada no plano.
  </p>

  <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 32px;">
    ${objectives
      .map(
        (obj, idx) => `
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0284c7; border-radius: 10px; padding: 18px 20px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
          <span style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #0284c7; letter-spacing: 0.5px;">
            Objetivo ${idx + 1} • Foco em ${escapeHtml(obj.gap)}
          </span>
          <span style="background: #eff6ff; color: #0369a1; border: 1px solid #bfdbfe; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 12px;">
            Prazo: ${escapeHtml(obj.prazo)}
          </span>
        </div>
        <h3 style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0 0 8px; line-height: 1.5;">
          ${escapeHtml(obj.meta)}
        </h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin-top: 10px; border-top: 1px solid #e2e8f0; padding-top: 10px;">
          <div>
            <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin: 0 0 2px;">Indicador de Sucesso</p>
            <p style="font-size: 12px; color: #334155; margin: 0;">${escapeHtml(obj.indicador)}</p>
          </div>
          <div>
            <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin: 0 0 2px;">Recursos de Apoio</p>
            <p style="font-size: 12px; color: #334155; margin: 0;">${escapeHtml(obj.recurso)}</p>
          </div>
        </div>
      </div>
    `
      )
      .join("")}
  </div>

  <!-- SEÇÃO 3: PLANO DE AÇÃO (MODELO 70-20-10) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    3. Plano de Ação Estruturado
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Detalhamento operacional das ações práticas, recursos envolvidos, prazos de entrega e responsáveis.
  </p>

  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 16px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Ação Prática</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px;">Recursos Necessários</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 110px;">Prazo</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; width: 140px;">Responsável</th>
        </tr>
      </thead>
      <tbody>
        ${actionPlan
          .map((row, idx) => {
            const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
            return `
            <tr style="background: ${rowBg}; border-top: 1px solid #e2e8f0;">
              <td style="padding: 12px 16px; font-weight: 600; color: #0f172a;">${escapeHtml(row.acao)}</td>
              <td style="padding: 12px 16px; color: #475569;">${escapeHtml(row.recursos)}</td>
              <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">${escapeHtml(row.prazo)}</td>
              <td style="padding: 12px 16px; color: #334155; font-size: 12px;">${escapeHtml(row.responsavel)}</td>
            </tr>
          `;
          })
          .join("")}
      </tbody>
    </table>
  </div>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 28px;">
    <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #64748b;">
      <strong>Nota Metodológica:</strong> O plano segue a lógica do modelo <strong>70-20-10</strong>, combinando experiência prática na rotina, troca estruturada com gestor e aprendizado formal direcionado.
    </p>
  </div>

  <!-- SEÇÃO 4: ACOMPANHAMENTO -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    4. Rituais de Acompanhamento &amp; Gestão
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Governança do plano para assegurar cadência, alinhamento com a liderança e avaliação contínua de evolução.
  </p>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px 20px; margin-bottom: 32px;">
    <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155; line-height: 1.8;">
      <li>Check-ins mensais com gestor para alinhamento e calibração de rotas</li>
      <li>Avaliação trimestral da evolução com base em evidências práticas</li>
      <li>Uso de indicadores práticos de aplicação no trabalho</li>
      <li>Feedback 360° quando fizer sentido para cruzar percepções com pares e clientes internos</li>
      <li>Metas acompanhadas por OKRs e feedback contínuo</li>
    </ul>
  </div>

  <!-- SEÇÃO 5: RECURSOS RECOMENDADOS -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    5. Recursos Recomendados para Capacitação
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Ferramentas, cursos e trilhas de suporte indicadas para apoiar o desenvolvimento das competências.
  </p>

  <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 32px;">
    ${recursos
      .map(
        (item) => `
      <span style="background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; font-size: 13px; font-weight: 600; padding: 6px 14px; border-radius: 20px; display: inline-block; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
        ${escapeHtml(item)}
      </span>
    `
      )
      .join("")}
  </div>

  <!-- SEÇÃO 6: CONCLUSÃO EXECUTIVA -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    6. Conclusão Executiva
  </h2>
  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 22px; margin-bottom: 24px;">
    <p style="font-size: 14px; line-height: 1.7; color: #334155; margin: 0;">
      ${escapeHtml(nome)} já possui competências úteis para sustentar seu desenvolvimento. Com evolução consistente nas competências priorizadas e execução do plano dentro do prazo estimado de <strong>${escapeHtml(prazo)}</strong>, sua prontidão para o cargo de <strong>${escapeHtml(cargoDesejado)}</strong> tende a aumentar de forma concreta e observável.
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
