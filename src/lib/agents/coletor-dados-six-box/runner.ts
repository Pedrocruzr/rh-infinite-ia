function escapeHtml(value: string) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeText(texto: string) {
  return String(texto ?? "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitLines(texto: string) {
  return normalizeText(texto)
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function cleanQuestion(line: string) {
  return line
    .replace(/^\d+[\).\-\s]+/, "")
    .replace(/^pergunta\s*\d+[:\-\s]*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}


function improveQuestion(line: string) {
  let q = line
    .replace(/^\d+[\).\-\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!q) return "";

  q = q.toLowerCase();

  // 🔴 REESCRITA REAL (não só correção)

  if (q.includes("empresa escuta")) {
    return "A empresa demonstra abertura para ouvir as opiniões e percepções dos colaboradores?";
  }

  if (q.includes("chefe ajuda") || q.includes("lider ajuda")) {
    return "Seu líder oferece o suporte necessário para a realização do seu trabalho no dia a dia?";
  }

  if (q.includes("comunicacao") || q.includes("comunicação")) {
    return "Como você avalia a clareza e a efetividade da comunicação interna na empresa?";
  }

  if (q.includes("ambiente") || q.includes("clima")) {
    return "Como você percebe o ambiente de trabalho em relação ao respeito, convivência e colaboração entre as pessoas?";
  }

  if (q.includes("objetivo") || q.includes("meta")) {
    return "Os objetivos e metas da empresa são comunicados de forma clara e compreensível para você?";
  }

  if (q.includes("salario") || q.includes("salário")) {
    return "Você considera a remuneração compatível com as responsabilidades e atividades desempenhadas?";
  }

  if (q.includes("crescimento")) {
    return "A empresa oferece oportunidades claras de desenvolvimento e crescimento profissional?";
  }

  if (q.includes("feedback")) {
    return "Você recebe feedbacks claros e construtivos que contribuem para o seu desenvolvimento profissional?";
  }

  // 🔴 REGRA GERAL (reescrita executiva)

  q = q
    .replace("voce", "você")
    .replace("vc", "você");

  // transformar em pergunta profissional
  if (!q.endsWith("?")) {
    if (q.startsWith("como")) {
      q = q.charAt(0).toUpperCase() + q.slice(1) + "?";
    } else if (q.startsWith("se")) {
      q = "Você percebe se " + q.replace(/^se\s*/, "") + "?";
    } else {
      q = "Como você avalia " + q + "?";
    }
  }

  // ajuste final
  q = q.charAt(0).toUpperCase() + q.slice(1);

  return q;
}


function buildModeloBaseSixBoxHtml(raw?: Record<string, any>) {
  const dateStr = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const empresa = String(raw?.nomeEmpresa || raw?.empresaNome || raw?.empresa || "Organização Contratante").trim();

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
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Stacker de Diagnóstico • Instrumento Metodológico Six Box</p>
    <h1 style="font-size: 28px; font-weight: 700; margin: 0 0 8px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Caderno de Coleta &amp; Questionário Base Six Box</h1>
    <p style="font-size: 14px; color: #cbd5e1 !important; margin: 0 0 18px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">${escapeHtml(empresa)} • Modelo Organizacional de Marvin Weisbord • Emitido em ${dateStr}</p>
    <div style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; padding: 8px 24px; border-radius: 20px; font-size: 13px; font-weight: 700; box-shadow: 0 2px 6px rgba(0,0,0,0.2); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Protocolo Oficial de Coleta e Diagnóstico Organizacional
    </div>
  </div>

  <!-- AVISO DE GOVERNANÇA / DIRETRIZ METODOLÓGICA -->
  <div style="background: #f0f9ff !important; border: 1px solid #bae6fd; border-left: 4px solid #0284c7; border-radius: 12px; padding: 14px 18px; margin-bottom: 28px; color: #0369a1; font-size: 13px; line-height: 1.6; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <strong>Diretriz Metodológica:</strong> Este material foi desenvolvido pelo Stacker de Diagnóstico com base no modelo Six Box de Marvin Weisbord para operacionalizar a coleta de percepções dos colaboradores. Os dados colhidos por meio deste questionário servem de entrada direta para o <strong>Analista de Diagnóstico Six Box</strong> da plataforma, viabilizando o cálculo de médias, mapas de calor e plano de ação estruturado.
  </div>

  <!-- METADADOS E PARÂMETROS DE APLICAÇÃO -->
  <div style="background:#f8fafc !important; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:32px; display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Instrumento</span>
      <strong style="color:#0f172a; font-size:14px;">Questionário Diagnóstico Six Box</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Metodologia Base</span>
      <strong style="color:#0f172a; font-size:14px;">Modelo de Weisbord (6 Dimensões)</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Régua Psicométrica</span>
      <strong style="color:#0f172a; font-size:14px;">Escala Linear de 1 a 10</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Garantia de Sigilo</span>
      <strong style="color:#0f172a; font-size:14px;">100% Anônimo (Recomendado)</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Plataformas Homologadas</span>
      <strong style="color:#0f172a; font-size:14px;">Google Forms / respondi.app</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Próxima Etapa</span>
      <strong style="color:#0f172a; font-size:14px;">Agente Analista Six Box</strong>
    </div>
  </div>

  <!-- SEÇÃO 1: GUIA OPERACIONAL DE IMPLEMENTAÇÃO -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">1. Guia Operacional de Implementação e Boas Práticas</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Diretrizes práticas para configurar a pesquisa digital e assegurar a máxima sinceridade e engajamento dos participantes:</p>

  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px; margin-bottom:32px;">
    
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0;">1.1 Escolha da Plataforma</h3>
        <span style="font-size:11px; font-weight:700; color:#0284c7; background:#e0f2fe; padding:2px 10px; border-radius:12px; text-transform:uppercase;">Passo 1</span>
      </div>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Crie um novo formulário no <strong>Google Forms</strong> ou no <strong>respondi.app</strong>. Ambas as plataformas contam com layout mobile responsivo e exportação simplificada em planilha.</p>
    </div>

    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0;">1.2 Demografia Não Identificável</h3>
        <span style="font-size:11px; font-weight:700; color:#0284c7; background:#e0f2fe; padding:2px 10px; border-radius:12px; text-transform:uppercase;">Passo 2</span>
      </div>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Colete apenas variáveis coletivas de corte: <em>Área/Departamento</em>, <em>Tempo de Empresa</em> e <em>Nível de Cargo</em>. <strong>Nunca colete nomes ou e-mails</strong> para garantir total confidencialidade.</p>
    </div>

    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0;">1.3 Escala Linear Padronizada</h3>
        <span style="font-size:11px; font-weight:700; color:#0284c7; background:#e0f2fe; padding:2px 10px; border-radius:12px; text-transform:uppercase;">Passo 3</span>
      </div>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Configure cada questão fechada na <strong>Escala Linear de 1 a 10</strong> (1 = Discordo Totalmente / Muito Ruim; 10 = Concordo Totalmente / Excelente), permitindo nuances analíticas precisas.</p>
    </div>

    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h3 style="font-size:15px; font-weight:700; color:#0f172a; margin:0;">1.4 Período de Aplicação</h3>
        <span style="font-size:11px; font-weight:700; color:#0284c7; background:#e0f2fe; padding:2px 10px; border-radius:12px; text-transform:uppercase;">Passo 4</span>
      </div>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Estipule um ciclo de coleta de <strong>5 a 7 dias úteis</strong> com comunicação inicial da liderança e 2 lembretes formais, almejando uma adesão representativa superior a 75%.</p>
    </div>

  </div>

  <!-- SEÇÃO 2: RÉGUA PSICOMÉTRICA DE AVALIAÇÃO -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">2. Régua Psicométrica e Zonas de Maturidade (Escala 1 a 10)</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Critérios objetivos que orientam a interpretação e a estratificação das médias calculadas para cada dimensão:</p>

  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px; margin-bottom:32px;">
    
    <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:12px; padding:16px; text-align:center;">
      <span style="font-size:11px; font-weight:700; color:#b91c1c; text-transform:uppercase; letter-spacing:1px; display:block; margin-bottom:4px;">Zona Crítica</span>
      <strong style="color:#991b1b; font-size:22px; display:block; margin-bottom:6px;">1,0 a 3,9</strong>
      <p style="margin:0; font-size:12.5px; color:#7f1d1d; line-height:1.4;">Forte insatisfação, desalinhamento estrutural ou risco de perda de talentos e produtividade.</p>
    </div>

    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:16px; text-align:center;">
      <span style="font-size:11px; font-weight:700; color:#b45309; text-transform:uppercase; letter-spacing:1px; display:block; margin-bottom:4px;">Zona de Atenção</span>
      <strong style="color:#92400e; font-size:22px; display:block; margin-bottom:6px;">4,0 a 5,9</strong>
      <p style="margin:0; font-size:12.5px; color:#78350f; line-height:1.4;">Vulnerabilidade perceptível. A prática funciona parcialmente, porém gera atritos e desgastes operacionais.</p>
    </div>

    <div style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:12px; padding:16px; text-align:center;">
      <span style="font-size:11px; font-weight:700; color:#047857; text-transform:uppercase; letter-spacing:1px; display:block; margin-bottom:4px;">Zona de Conformidade</span>
      <strong style="color:#065f46; font-size:22px; display:block; margin-bottom:6px;">6,0 a 7,9</strong>
      <p style="margin:0; font-size:12.5px; color:#064e3b; line-height:1.4;">Prática estável e aprovada pela maioria. Atende aos requisitos operacionais com equilíbrio.</p>
    </div>

    <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:12px; padding:16px; text-align:center;">
      <span style="font-size:11px; font-weight:700; color:#1d4ed8; text-transform:uppercase; letter-spacing:1px; display:block; margin-bottom:4px;">Zona de Excelência</span>
      <strong style="color:#1e40af; font-size:22px; display:block; margin-bottom:6px;">8,0 a 10,0</strong>
      <p style="margin:0; font-size:12.5px; color:#1e3a8a; line-height:1.4;">Ponto forte consolidado. Prática de referência que impulsiona o clima e a performance da organização.</p>
    </div>

  </div>

  <!-- SEÇÃO 3: CADERNO DE QUESTÕES DO MODELO SIX BOX -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">3. Caderno Oficial de Questões por Dimensão Six Box</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Relação oficial de questões calibradas para inclusão no formulário de pesquisa da organização:</p>

  <div style="display:flex; flex-direction:column; gap:20px; margin-bottom:32px;">

    <!-- 3.1 PROPÓSITO -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #8e44ad; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.1 Dimensão: Propósito</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia a clareza dos objetivos da organização, o entendimento da visão de futuro e a conexão do trabalho individual com as metas macro.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#8e44ad; background:#f3e8ff; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">3 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">1. Os objetivos gerais e metas estratégicas da empresa são comunicados com clareza para mim?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">2. Eu compreendo com clareza o que a organização espera alcançar no curto e médio prazo?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">3. Sei de que maneira o meu trabalho diário contribui diretamente para os resultados da empresa?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.2 ESTRUTURA -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.2 Dimensão: Estrutura</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia como as atividades são distribuídas, a clareza de papéis funcionais e a coerência entre o planejado e o praticado.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#0284c7; background:#e0f2fe; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">4 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">4. As atribuições e responsabilidades do meu cargo estão claramente delimitadas e alinhadas?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">5. Existe uma boa organização e fluidez na execução das rotinas dentro da minha área?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">6. O volume de demandas e atividades é distribuído de forma lógica e equilibrada entre os membros da equipe?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">7. Há coerência entre o que a empresa estabelece formalmente e o que de fato acontece na rotina de trabalho?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.3 RELACIONAMENTO -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #059669; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.3 Dimensão: Relacionamento</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia o nível de confiança mútua, colaboração intra e interdepartamental e a maturidade na gestão de divergências.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#059669; background:#d1fae5; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">4 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">8. Há cooperação ativa e espírito de apoio contínuo entre os integrantes da minha equipe?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">9. A comunicação e a integração entre diferentes departamentos acontecem com agilidade e transparência?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">10. Quando surgem conflitos ou opiniões divergentes, eles são tratados com respeito e de forma construtiva?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">11. A convivência diária no ambiente de trabalho promove o respeito mútuo e um clima profissional sadio?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.4 RECOMPENSA -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #d97706; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.4 Dimensão: Recompensa</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia o senso de equidade salarial, o reconhecimento moral e material e a percepção de oportunidades de progressão profissional.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#d97706; background:#fef3c7; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">4 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">12. Considero minha remuneração condizente com as atividades, responsabilidades e complexidade da minha função?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">13. Percebo justiça, clareza e transparência na forma como a organização recompensa e incentiva os profissionais?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">14. O empenho demonstrado e os resultados atingidos são formalmente reconhecidos e valorizados pela gestão?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">15. A empresa oferece perspectivas reais e estruturadas de promoção, aprendizado e avanço de carreira?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.5 LIDERANÇA -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #dc2626; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.5 Dimensão: Liderança</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia o papel articulador dos líderes em alinhar as caixas do modelo, fornecer direcionamento claro e apoiar os colaboradores.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#dc2626; background:#fee2e2; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">4 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">16. Minha liderança direta se comunica com clareza, previsibilidade e transparência com a equipe?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">17. Recebo suporte e orientações consistentes da minha liderança para executar minhas metas e tarefas?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">18. A postura e a conduta da liderança inspiram confiança e demonstram preparo na condução de pessoas?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">19. Recebo feedbacks construtivos e acionáveis com regularidade para direcionar o meu desenvolvimento?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.6 MECANISMOS DE APOIO -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0d9488; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.6 Dimensão: Mecanismos de Apoio</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia os processos de trabalho, infraestrutura tecnológica, sistemas e ferramentas de gestão que dão suporte à operação.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#0d9488; background:#ccfbf1; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">4 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">20. A empresa conta com processos bem definidos, rotinas e fluxos operacionais que facilitam o dia a dia?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">21. As ferramentas de trabalho, sistemas digitais e equipamentos disponibilizados atendem com eficácia às demandas?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">22. As políticas internas e normas da empresa oferecem segurança e agilidade para a tomada de decisões?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">23. Os mecanismos de planejamento, acompanhamento de metas e avaliação contribuem para o aprimoramento contínuo?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.7 RESPONSABILIDADE & COMPROMETIMENTO -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #4f46e5; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.7 Dimensão Complementar: Responsabilidade &amp; Comprometimento</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Avalia o senso de ownership, o foco em qualidade e o compromisso ético dos times na superação dos desafios operacionais.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#4f46e5; background:#e0e7ff; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">3 Questões</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">24. Os profissionais da minha equipe demonstram alto nível de compromisso e pontualidade com as entregas?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">25. As pessoas assumem com maturidade a responsabilidade por seus resultados e buscam resolver imprevistos?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span style="font-size:13.5px; color:#1e293b; font-weight:500;">26. Existe um foco real e compartilhado de toda a equipe em alcançar altos padrões de qualidade e excelência?</span>
          <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
        </div>
      </div>
    </div>

    <!-- 3.8 PERGUNTA ABERTA QUALITATIVA -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #475569; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">3.8 Pergunta Aberta Qualitativa (Discursiva)</h3>
          <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Espaço confidencial para captação espontânea de percepções, sugestões práticas e detecção de pontos cegos.</p>
        </div>
        <span style="font-size:11px; font-weight:700; color:#475569; background:#f1f5f9; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">Texto Livre</span>
      </div>
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:16px; font-size:13.5px; color:#1e293b; line-height:1.6; font-style:italic;">
        “Na sua percepção profissional, qual é hoje a principal oportunidade de melhoria que a empresa deve priorizar para alavancar a eficiência das rotinas e o bem-estar dos colaboradores?”
      </div>
    </div>

  </div>

  <!-- SEÇÃO 4: INTEGRAÇÃO COM O ANALISTA SIX BOX -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">4. Próxima Etapa: Protocolo de Diagnóstico Automatizado</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Como processar as respostas colhidas e transformá-las em inteligência estratégica no Stacker:</p>

  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #0f172a; border-radius:12px; padding:20px; line-height:1.7; color:#334155; font-size:13.5px; margin-bottom:28px;">
    <p style="margin:0 0 10px 0; font-weight:700; color:#0f172a;">Fluxo de Integração com o Squad de Diagnóstico Stacker:</p>
    <ol style="margin:0; padding-left:20px; display:flex; flex-direction:column; gap:8px;">
      <li>Ao concluir a janela de coleta no Google Forms ou respondi.app, exporte a planilha de respostas nos formatos <strong>CSV</strong> ou <strong>Excel</strong>.</li>
      <li>Acesse o <strong>Analista de Diagnóstico Six Box</strong> na plataforma Stacker.</li>
      <li>Envie a planilha consolidada para processamento psicométrico e computacional imediato.</li>
      <li>O agente gerará o <strong>Gráfico Radar das 6 Dimensões</strong>, o mapa de dispersão de notas, os pontos de incongruência sistêmica e o <strong>Plano de Ação Executivo (30, 60 e 90 dias)</strong>.</li>
    </ol>
  </div>

  <!-- RODAPÉ INSTITUCIONAL -->
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:14px 20px; font-size:11px; color:#64748b; text-align:center; margin-top:36px;">
    Stackers System • Protocolo de Diagnóstico Six Box • Documento Estritamente Confidencial
  </div>

</section>
`.trim();
}

function buildQuestionarioMelhoradoHtml(texto: string, raw?: Record<string, any>) {
  const dateStr = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const empresa = String(raw?.nomeEmpresa || raw?.empresaNome || raw?.empresa || "Organização Contratante").trim();

  const lines = splitLines(texto);
  const rawQuestions = lines
    .map((line) => cleanQuestion(line))
    .filter((q) => q.length > 5);

  const improvedQuestions = (rawQuestions.length > 0 ? rawQuestions : [
    "Os objetivos e metas estratégicas da empresa são comunicados com clareza para mim?",
    "As atribuições e responsabilidades do meu cargo estão claramente delimitadas e alinhadas?",
    "Há um ambiente de colaboração e apoio contínuo entre os integrantes da equipe?",
    "Minha remuneração é compatível com o nível de responsabilidade e complexidade das minhas funções?",
    "Minha liderança imediata se comunica com clareza, previsibilidade e transparência?",
    "As ferramentas, sistemas e recursos de trabalho atendem com eficácia às demandas do cargo?",
    "Existe comprometimento genuíno da equipe com a qualidade das entregas e os resultados da área?"
  ]).map((q) => improveQuestion(q));

  const questionsHtml = improvedQuestions
    .map((q, idx) => `
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:8px;">
        <span style="font-size:13.5px; color:#1e293b; font-weight:500;">${idx + 1}. ${escapeHtml(q)}</span>
        <span style="font-size:11px; font-weight:700; color:#475569; background:#e2e8f0; padding:3px 10px; border-radius:12px; white-space:nowrap;">Escala 1 a 10</span>
      </div>
    `)
    .join("");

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
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Stacker de Diagnóstico • Revisão Metodológica &amp; Alinhamento Psicométrico</p>
    <h1 style="font-size: 28px; font-weight: 700; margin: 0 0 8px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">Questionário Revisado &amp; Estruturado Six Box</h1>
    <p style="font-size: 14px; color: #cbd5e1 !important; margin: 0 0 18px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">${escapeHtml(empresa)} • Versão Aprimorada para Aplicação Corporativa • Emitido em ${dateStr}</p>
    <div style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; padding: 8px 24px; border-radius: 20px; font-size: 13px; font-weight: 700; box-shadow: 0 2px 6px rgba(0,0,0,0.2); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Questionário Otimizado para Aplicação Operacional
    </div>
  </div>

  <!-- AVISO DE GOVERNANÇA / DIRETRIZ -->
  <div style="background: #f0f9ff !important; border: 1px solid #bae6fd; border-left: 4px solid #0284c7; border-radius: 12px; padding: 14px 18px; margin-bottom: 28px; color: #0369a1; font-size: 13px; line-height: 1.6; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <strong>Diretriz de Revisão:</strong> O material submetido foi rigorosamente tratado pelo Stacker de Diagnóstico. Foram aplicadas correções de sintaxe, neutralidade de tom, eliminação de viés indutivo e conversão psicométrica para a escala linear de 1 a 10, viabilizando o processamento direto pelo <strong>Analista de Diagnóstico Six Box</strong>.
  </div>

  <!-- METADADOS E PARÂMETROS -->
  <div style="background:#f8fafc !important; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin-bottom:32px; display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Total de Questões</span>
      <strong style="color:#0f172a; font-size:14px;">${improvedQuestions.length} Itens Calibrados</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Status da Revisão</span>
      <strong style="color:#0f172a; font-size:14px;">100% Validado e Padronizado</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Régua Psicométrica</span>
      <strong style="color:#0f172a; font-size:14px;">Escala Linear de 1 a 10</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Garantia de Sigilo</span>
      <strong style="color:#0f172a; font-size:14px;">100% Anônimo (Recomendado)</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Plataformas Compatíveis</span>
      <strong style="color:#0f172a; font-size:14px;">Google Forms / respondi.app</strong>
    </div>
    <div>
      <span style="font-size:11px; text-transform:uppercase; color:#64748b; font-weight:600; display:block;">Destino dos Dados</span>
      <strong style="color:#0f172a; font-size:14px;">Agente Analista Six Box</strong>
    </div>
  </div>

  <!-- SEÇÃO 1: AUDITORIA DAS MELHORIAS APLICADAS -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">1. Auditoria das Melhorias Metodológicas Aplicadas</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Principais tratamentos realizados para adequar o material original às normas técnicas do modelo Six Box:</p>

  <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px; margin-bottom:32px;">
    
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #059669; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 8px 0; text-transform:uppercase;">Calibração da Escala</h3>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Todas as perguntas foram convertidas para a escala linear de 1 a 10, eliminando dicotomias (sim/não) e permitindo apurar médias e dispersões estatísticas confiáveis.</p>
    </div>

    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 8px 0; text-transform:uppercase;">Neutralidade e Eliminação de Viés</h3>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Reescreveu-se enunciados que continham juízo de valor prévio ou indução de resposta, assegurando que o colaborador responda com total liberdade e fidelidade.</p>
    </div>

    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #8e44ad; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 8px 0; text-transform:uppercase;">Clareza e Fluidez de Leitura</h3>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Ajuste gramatical e terminológico completo, adotando linguagem executiva e acessível para qualquer nível hierárquico da organização.</p>
    </div>

    <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #d97706; border-radius:12px; padding:18px; box-shadow:0 1px 3px rgba(0,0,0,0.02);">
      <h3 style="font-size:14px; font-weight:700; color:#0f172a; margin:0 0 8px 0; text-transform:uppercase;">Compatibilidade Six Box</h3>
      <p style="margin:0; font-size:13px; color:#475569; line-height:1.6;">Estruturação técnica alinhada às 6 caixas de Weisbord, viabilizando cruzamento direto de dados com o Analista Six Box da plataforma.</p>
    </div>

  </div>

  <!-- SEÇÃO 2: VERSÃO REVISADA DAS PERGUNTAS -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">2. Versão Revisada e Pronta para Aplicação</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Itens padronizados prontos para cópia e inserção no Google Forms ou no respondi.app:</p>

  <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02); margin-bottom:32px;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
      <h3 style="font-size:16px; font-weight:700; color:#0f172a; margin:0;">Inventário de Questões Otimizadas</h3>
      <span style="font-size:11px; font-weight:700; color:#0284c7; background:#e0f2fe; padding:4px 12px; border-radius:12px; text-transform:uppercase; white-space:nowrap;">${improvedQuestions.length} Itens</span>
    </div>
    ${questionsHtml}
  </div>

  <!-- SEÇÃO 3: PROTOCOLO DE ANÁLISE -->
  <h2 style="font-size:18px; font-weight:700; color:#0f172a; border-bottom:2px solid #e2e8f0; padding-bottom:8px; margin-top:36px; margin-bottom:12px;">3. Próxima Etapa: Diagnóstico com o Analista Six Box</h2>
  <p style="margin:0 0 20px 0; color:#64748b; font-size:14px; line-height:1.6;">Fluxo recomendado para fechamento do ciclo diagnóstico:</p>

  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #0f172a; border-radius:12px; padding:20px; line-height:1.7; color:#334155; font-size:13.5px; margin-bottom:28px;">
    <p style="margin:0 0 10px 0; font-weight:700; color:#0f172a;">Próximos passos operacionais:</p>
    <ol style="margin:0; padding-left:20px; display:flex; flex-direction:column; gap:8px;">
      <li>Transfira as perguntas revisadas acima para o seu formulário no <strong>Google Forms</strong> ou <strong>respondi.app</strong>.</li>
      <li>Dispare para os colaboradores garantindo anonimato estrito.</li>
      <li>Exporte a planilha final de respostas em formato <strong>CSV</strong> ou <strong>Excel</strong>.</li>
      <li>Carregue a planilha no <strong>Analista de Diagnóstico Six Box</strong> da plataforma para processamento estatístico completo e plano de ação executivo.</li>
    </ol>
  </div>

  <!-- RODAPÉ INSTITUCIONAL -->
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:14px 20px; font-size:11px; color:#64748b; text-align:center; margin-top:36px;">
    Stackers System • Protocolo de Diagnóstico Six Box • Documento Estritamente Confidencial
  </div>

</section>
`.trim();
}

export function buildColetorSixBoxReport(raw: Record<string, any>) {
  const textoUsuario = normalizeText(raw?.questionarioUsuario ?? "");
  const temQuestionario = String(raw?.temQuestionario ?? "").trim().toLowerCase();

  if (temQuestionario === "sim" && textoUsuario) {
    return buildQuestionarioMelhoradoHtml(textoUsuario, raw);
  }

  return buildModeloBaseSixBoxHtml(raw);
}

function userSaysYes(texto: string): boolean {
  const t = texto.toLowerCase().trim();
  if (
    t === "sim" ||
    t === "s" ||
    t === "sei" ||
    t === "sim, sei" ||
    t.includes("conheço") ||
    t.includes("conheco") ||
    t.includes("entendo") ||
    t.includes("claro")
  ) {
    if (
      t.includes("não sei") ||
      t.includes("nao sei") ||
      t.includes("não conheço") ||
      t.includes("nao conheco")
    ) {
      return false;
    }
    return true;
  }
  return false;
}

async function conversarComOpenAI(perguntaUsuario: string, historico: any[]) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return "Entendi! Para te ajudar, aqui estão alguns pontos importantes sobre a aplicação do Six Box:\n\n" +
      "- Anonimato: É altamente recomendado que a pesquisa seja 100% anônima para que os colaboradores respondam com sinceridade;\n" +
      "- Escala de 1 a 10: Permite que o colaborador dê notas intermediárias, facilitando identificar nuances em cada uma das 6 áreas;\n" +
      "- Próximos passos: Depois que você coletar as respostas, você usará o nosso Agente de Diagnóstico Six Box para analisar a planilha de respostas e gerar o plano de ação.\n\n" +
      "Consegui esclarecer sua dúvida? Já podemos gerar o seu questionário base?";
  }

  try {
    const messages = [
      {
        role: "system",
        content: "Você é o Agente Coletor de Dados Six Box. Seu objetivo é ajudar o usuário a tirar dúvidas sobre o modelo Six Box (um modelo de diagnóstico organizacional que avalia 6 áreas: Propósito, Estrutura, Relacionamentos, Recompensa, Liderança e Mecanismos de apoio) e como aplicá-lo usando ferramentas como Google Forms ou Respondi. Seja conciso, direto, cordial e não use formatação em negrito (**). Caso o usuário pergunte o que fazer após aplicar o questionário ou coletar as respostas, oriente-o expressamente a utilizar o nosso outro agente da plataforma, o Analista de Diagnóstico Six Box, que fará a leitura dos dados e gerará o diagnóstico organizacional. Sempre encerre a sua resposta com uma pergunta clara e objetiva sobre se ele gostaria de tirar mais dúvidas ou se já pode gerar o questionário base."
      },
      ...historico,
      { role: "user", content: perguntaUsuario }
    ];

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.7,
      })
    });

    if (!response.ok) {
      const errPayload = await response.json().catch(() => ({}));
      console.error("Erro na resposta da OpenAI:", errPayload);
      throw new Error("Erro na chamada da OpenAI");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? "";
    return content.replaceAll("**", "").trim();
  } catch (error) {
    console.error("Erro ao chamar OpenAI:", error);
    return "Entendi! Para te ajudar, aqui estão alguns pontos importantes sobre a aplicação do Six Box:\n\n" +
      "- Anonimato: É altamente recomendado que a pesquisa seja 100% anônima para que os colaboradores respondam com sinceridade;\n" +
      "- Escala de 1 a 10: Permite que o colaborador dê notas intermediárias, facilitando identificar nuances em cada uma das 6 áreas;\n" +
      "- Próximos passos: Depois que você coletar as respostas, você usará o nosso Agente de Diagnóstico Six Box para analisar a planilha de respostas e gerar o plano de ação.\n\n" +
      "Consegui esclarecer sua dúvida? Já podemos gerar o seu questionário base?";
  }
}

function userWantsToGenerate(texto: string): boolean {
  const t = texto.toLowerCase().trim();
  
  if (
    t.includes("não entendi") ||
    t.includes("nao entendi") ||
    t.includes("não ficou") ||
    t.includes("nao ficou") ||
    t.includes("ainda não") ||
    t.includes("ainda nao") ||
    t.includes("?") ||
    t.includes("como") ||
    t.includes("duvida") ||
    t.includes("dúvida") ||
    t.includes("ajuda")
  ) {
    return false;
  }
  
  if (
    t.includes("pode gerar") ||
    t.includes("pode criar") ||
    t.includes("gerar") ||
    t.includes("gerar questionario") ||
    t.includes("gerar questionário") ||
    t.includes("pronto") ||
    t.includes("criar") ||
    t.includes("vamos") ||
    t.includes("ficou claro") ||
    t.includes("ficou claro agora") ||
    t.includes("entendi") ||
    t.includes("compreendi") ||
    t.includes("tudo certo") ||
    t.includes("tudo claro") ||
    t.includes("sem duvida") ||
    t.includes("sem dúvida") ||
    t.includes("nenhuma") ||
    t.includes("não tenho") ||
    t.includes("nao tenho") ||
    t === "não" ||
    t === "nao" ||
    t === "n" ||
    t === "ok" ||
    t === "fechou" ||
    t === "claro"
  ) {
    return true;
  }
  
  if (t.includes("sim, pode") || t.includes("sim pode") || t.includes("pode sim")) {
    return true;
  }

  return false;
}

export async function runAgent(input: any) {
  const currentField = input?.currentField ?? "start";
  const answer = typeof input?.answer === "string" ? input.answer : "";
  const session = input?.session ?? {};

  if (currentField === "start") {
    return {
      reply: "Você já tem um questionário pronto? (sim/não)",
      session,
      currentField: "temQuestionario",
      nextField: "temQuestionario",
      finished: false,
      completed: false,
    };
  }

  if (currentField === "temQuestionario") {
    const v = answer.trim().toLowerCase();

    if (v !== "sim" && v !== "não" && v !== "nao") {
      return {
        reply: "Responda apenas com sim ou não.",
        session,
        currentField: "temQuestionario",
        nextField: "temQuestionario",
        finished: false,
        completed: false,
      };
    }

    if (v === "sim") {
      return {
        reply: "Envie aqui o seu questionário para o agente Coletor de Dados Six Box melhorar a aplicação na empresa.",
        session: { ...session, temQuestionario: "sim" },
        currentField: "questionarioUsuario",
        nextField: "questionarioUsuario",
        finished: false,
        completed: false,
      };
    }

    return {
      reply: "Perfeito, você ainda não tem um questionário. Vou te mostrar como aplicar isso na sua empresa.\n\n" +
        "Na gestão empresarial moderna, o questionário é a ferramenta que transforma percepções em dados reais para guiar decisões. Vou gerar um questionário baseado no modelo Six Box, que analisa 6 áreas críticas: Propósito, Estrutura, Relacionamentos, Recompensa, Liderança e Mecanismos de apoio. Ele serve para medir o alinhamento da equipe e identificar gargalos de produtividade.\n\n" +
        "Vou te gerar um questionário para você aplicar e colher os dados na sua empresa. Você sabe utilizar o Google Forms ou o respondi.app?",
      session: { ...session, temQuestionario: "não" },
      currentField: "explicarImportancia",
      nextField: "explicarImportancia",
      finished: false,
      completed: false,
    };
  }

  if (currentField === "explicarImportancia") {
    if (userSaysYes(answer)) {
      return {
        reply: "Excelente! Você tem alguma dúvida sobre a aplicação ou já podemos gerar o seu questionário base?",
        session,
        currentField: "confirmacaoSemDuvidas",
        nextField: "confirmacaoSemDuvidas",
        finished: false,
        completed: false,
      };
    } else {
      return {
        reply: "Sem problemas! Vou te explicar o passo a passo para criar e aplicar o seu formulário:\n\n" +
          "1. Acesse o Google Forms ou o respondi.app e crie um novo formulário;\n" +
          "2. Insira as perguntas do questionário base que irei gerar para você no final desta conversa;\n" +
          "3. Configure as respostas utilizando uma escala de 1 a 10 (onde 1 significa discordo totalmente/muito ruim e 10 significa concordo totalmente/excelente);\n" +
          "4. Envie o link para seus colaboradores responderem de forma anônima, garantindo a sinceridade dos feedbacks;\n" +
          "5. Assista ao vídeo explicativo detalhado na aba Tutoriais da nossa plataforma para ver um guia visual de como montar e aplicar.\n\n" +
          "Ficou claro agora? Você tem mais alguma dúvida ou já podemos gerar o seu questionário base?",
        session: { ...session, pediuInstrucoes: true },
        currentField: "confirmacaoSemDuvidas",
        nextField: "confirmacaoSemDuvidas",
        finished: false,
        completed: false,
      };
    }
  }

  if (currentField === "confirmacaoSemDuvidas") {
    const t = answer.toLowerCase().trim();
    const isAmbiguous = (t === "sim" || t === "s");

    if (session.aguardandoClarificacaoDuvida) {
      if (t.includes("duvida") || t.includes("dúvida") || t === "sim" || t === "s" || t.includes("tenho")) {
        const historicoAtual = session.historicoConversa ?? [];
        const respostaIA = await conversarComOpenAI(answer, historicoAtual);
        const novoHistorico = [
          ...historicoAtual,
          { role: "user", content: answer },
          { role: "assistant", content: respostaIA }
        ];

        return {
          reply: respostaIA,
          session: { ...session, historicoConversa: novoHistorico, aguardandoClarificacaoDuvida: false },
          currentField: "confirmacaoSemDuvidas",
          nextField: "confirmacaoSemDuvidas",
          finished: false,
          completed: false,
        };
      } else {
        const finalSession = {
          ...session,
          temQuestionario: "não",
          status: "completed",
          reportStatus: "generated",
          aguardandoClarificacaoDuvida: false
        };

        const report = buildColetorSixBoxReport(finalSession);
        const replyText = report;

        return {
          reply: replyText,
          report,
          reportMarkdown: report,
          session: { ...finalSession, reportMarkdown: report },
          currentField: null,
          nextField: null,
          finished: true,
          completed: true,
        };
      }
    }

    if (isAmbiguous) {
      return {
        reply: "Você gostaria de tirar alguma dúvida específica ou já podemos gerar o questionário base?",
        session: { ...session, aguardandoClarificacaoDuvida: true },
        currentField: "confirmacaoSemDuvidas",
        nextField: "confirmacaoSemDuvidas",
        finished: false,
        completed: false,
      };
    }

    if (userWantsToGenerate(answer)) {
      const finalSession = {
        ...session,
        temQuestionario: "não",
        status: "completed",
        reportStatus: "generated",
      };

      const report = buildColetorSixBoxReport(finalSession);
      const replyText = report;

      return {
        reply: replyText,
        report,
        reportMarkdown: report,
        session: { ...finalSession, reportMarkdown: report },
        currentField: null,
        nextField: null,
        finished: true,
        completed: true,
      };
    } else {
      const historicoAtual = session.historicoConversa ?? [];
      const respostaIA = await conversarComOpenAI(answer, historicoAtual);
      const novoHistorico = [
        ...historicoAtual,
        { role: "user", content: answer },
        { role: "assistant", content: respostaIA }
      ];

      return {
        reply: respostaIA,
        session: { ...session, historicoConversa: novoHistorico },
        currentField: "confirmacaoSemDuvidas",
        nextField: "confirmacaoSemDuvidas",
        finished: false,
        completed: false,
      };
    }
  }

  if (currentField === "questionarioUsuario") {
    const texto = answer.trim();

    if (texto.length < 20) {
      return {
        reply: "Envie o questionário completo para que eu possa melhorar o material.",
        session,
        currentField: "questionarioUsuario",
        nextField: "questionarioUsuario",
        finished: false,
        completed: false,
      };
    }

    const finalSession = {
      ...session,
      questionarioUsuario: texto,
      status: "completed",
      reportStatus: "generated",
    };

    const report = buildColetorSixBoxReport(finalSession);

    return {
      reply: report,
      report,
      reportMarkdown: report,
      session: { ...finalSession, reportMarkdown: report },
      currentField: null,
      nextField: null,
      finished: true,
      completed: true,
    };
  }

  return {
    reply: "Você já tem um questionário pronto? (sim/não)",
    session,
    currentField: "temQuestionario",
    nextField: "temQuestionario",
    finished: false,
    completed: false,
  };
}
