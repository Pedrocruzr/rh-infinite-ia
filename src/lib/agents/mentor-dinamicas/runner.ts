import type { DynamicCategory, MentorDinamicasSession } from "./flow";

type DynamicBlock = {
  titulo: string;
  objetivo: string;
  participantes: string;
  tempo: string;
  materiais: string[];
  passos: string[];
  criterios: string[];
  erros: string[];
  variacoes: string[];
  nota: string;
};

const DYNAMICS_BY_CATEGORY: Record<DynamicCategory, DynamicBlock[]> = {
  "Comunicação": [
    {
      titulo: "Pitch de 1 Minuto",
      objetivo: "Avaliar clareza, síntese e organização da fala.",
      participantes: "Individual ou grupo.",
      tempo: "10 a 15 minutos.",
      materiais: ["Cronômetro", "Papel para anotações"],
      passos: [
        "Explique o objetivo da atividade em linguagem simples.",
        "Peça que cada participante apresente, em até 1 minuto, quem é, no que é bom e um exemplo de resultado.",
        "Dê 2 minutos de preparação antes da fala.",
        "Observe clareza, sequência lógica, objetividade e contato visual.",
        "Faça uma pergunta final para verificar capacidade de sustentar a comunicação.",
      ],
      criterios: [
        "Clareza ao falar",
        "Organização da fala",
        "Capacidade de síntese",
        "Escuta na etapa de perguntas",
      ],
      erros: [
        "Falar sem estrutura",
        "Responder de forma vaga",
        "Não sustentar a própria ideia",
      ],
      variacoes: [
        "Permitir resposta escrita antes da apresentação",
        "Autorizar apoio por tópicos em papel",
      ],
      nota: "Registre exemplos concretos do que a pessoa disse, como organizou a resposta e como reagiu à pergunta final.",
    },
    {
      titulo: "Explicando um Objeto Misterioso",
      objetivo: "Avaliar didática e capacidade de explicar algo com clareza.",
      participantes: "Individual.",
      tempo: "8 a 12 minutos.",
      materiais: ["Objeto simples ou imagem impressa"],
      passos: [
        "Mostre um objeto ou imagem.",
        "Peça que a pessoa explique como funciona ou para que serve.",
        "Solicite que adapte a explicação para alguém sem familiaridade com o tema.",
        "Observe clareza, didática e conexão entre ideias.",
      ],
      criterios: ["Didática", "Sequência lógica", "Adequação da linguagem", "Confiança"],
      erros: ["Falar de forma técnica demais", "Pular etapas da explicação", "Não adaptar a linguagem"],
      variacoes: ["Aceitar explicação com desenho de apoio", "Dar 1 minuto extra de preparação"],
      nota: "Procure evidências de linguagem simples, começo-meio-fim e preocupação em ser entendido.",
    },
  ],
  "Trabalho em Equipe": [
    {
      titulo: "Construção em Grupo com Regras Limitadas",
      objetivo: "Avaliar colaboração, divisão de tarefas e coordenação.",
      participantes: "Grupo de 4 a 6.",
      tempo: "20 minutos.",
      materiais: ["Papel", "Fita", "Canetas"],
      passos: [
        "Apresente uma tarefa prática com prazo curto.",
        "Defina uma restrição simples, como limitação de material.",
        "Observe como o grupo se organiza, escuta e distribui papéis.",
        "Peça uma breve reflexão final sobre como trabalharam juntos.",
      ],
      criterios: ["Cooperação", "Escuta", "Divisão de responsabilidades", "Apoio ao grupo"],
      erros: ["Competição interna", "Centralização", "Desorganização"],
      variacoes: ["Permitir um relator no grupo", "Aceitar planejamento visual antes da execução"],
      nota: "Observe quem integra o grupo e quem dificulta a cooperação.",
    },
    {
      titulo: "Problema Compartilhado",
      objetivo: "Avaliar construção coletiva de solução.",
      participantes: "Grupo.",
      tempo: "15 a 20 minutos.",
      materiais: ["Cenário impresso", "Papel"],
      passos: [
        "Entregue um problema organizacional simples.",
        "Peça que o grupo construa uma solução em conjunto.",
        "Observe quem escuta, complementa, organiza e concilia opiniões.",
      ],
      criterios: ["Escuta ativa", "Construção conjunta", "Flexibilidade", "Compromisso com o resultado"],
      erros: ["Interromper colegas", "Ignorar ideias úteis", "Forçar decisão sem consenso mínimo"],
      variacoes: ["Resposta falada ou escrita", "Tempo extra de alinhamento inicial"],
      nota: "Valorize colaboração efetiva, não apenas participação alta.",
    },
  ],
  "Liderança": [
    {
      titulo: "Delegação com Prazo Curto",
      objetivo: "Avaliar priorização, direcionamento e coordenação do grupo.",
      participantes: "Grupo.",
      tempo: "20 minutos.",
      materiais: ["Caso impresso", "Quadro ou papel"],
      passos: [
        "Apresente uma situação com várias tarefas urgentes.",
        "Peça que uma pessoa assuma a condução do grupo.",
        "Observe como distribui tarefas, orienta e acompanha.",
      ],
      criterios: ["Direcionamento", "Clareza", "Tomada de decisão", "Acompanhamento"],
      erros: ["Mandar sem escutar", "Não priorizar", "Centralizar tudo"],
      variacoes: ["Rodízio de liderança", "Registro escrito da divisão de tarefas"],
      nota: "Liderança saudável combina direção com escuta e responsabilidade.",
    },
    {
      titulo: "Condução de Reunião Simulada",
      objetivo: "Avaliar capacidade de organizar fala, decidir e manter foco.",
      participantes: "Individual ou grupo.",
      tempo: "15 minutos.",
      materiais: ["Tema de reunião", "Cronômetro"],
      passos: [
        "Peça que a pessoa conduza uma reunião curta sobre um problema.",
        "Observe abertura, objetivo, organização da conversa e fechamento.",
      ],
      criterios: ["Condução", "Foco", "Síntese", "Tomada de decisão"],
      erros: ["Perder o foco", "Não concluir", "Ignorar contribuições"],
      variacoes: ["Aceitar roteiro em tópicos", "Permitir tempo de preparo"],
      nota: "Observe se a pessoa consegue conduzir sem atropelar.",
    },
  ],
  "Criatividade": [
    {
      titulo: "Usos Inusitados",
      objetivo: "Avaliar geração de ideias e flexibilidade mental.",
      participantes: "Individual ou grupo.",
      tempo: "10 minutos.",
      materiais: ["Objeto comum", "Papel"],
      passos: [
        "Mostre um objeto simples.",
        "Peça que a pessoa proponha novos usos para ele.",
        "Observe variedade, originalidade e coerência.",
      ],
      criterios: ["Fluidez de ideias", "Originalidade", "Aplicabilidade", "Flexibilidade"],
      erros: ["Repetir ideias óbvias", "Ficar travado sem explorar", "Propor ideias sem sentido"],
      variacoes: ["Resposta oral ou escrita", "Trabalho em dupla"],
      nota: "Criatividade útil combina novidade e conexão com a realidade.",
    },
    {
      titulo: "Campanha Relâmpago",
      objetivo: "Avaliar criação rápida de solução ou proposta.",
      participantes: "Individual ou grupo.",
      tempo: "15 a 20 minutos.",
      materiais: ["Desafio prático", "Papel"],
      passos: [
        "Apresente um desafio de comunicação ou produto.",
        "Peça uma proposta rápida com ideia central, público e mensagem.",
      ],
      criterios: ["Ideia central", "Coerência", "Clareza", "Originalidade"],
      erros: ["Ideias soltas", "Falta de foco", "Sem conexão com o objetivo"],
      variacoes: ["Entrega em mapa mental", "Apresentação curta com apoio visual"],
      nota: "Observe criatividade com direção, não apenas imaginação livre.",
    },
  ],
  "Raciocínio Lógico": [
    {
      titulo: "Sequência de Prioridades",
      objetivo: "Avaliar organização lógica e justificativa de decisões.",
      participantes: "Individual.",
      tempo: "10 a 15 minutos.",
      materiais: ["Lista de tarefas ou problemas"],
      passos: [
        "Entregue várias tarefas com urgência e impacto diferentes.",
        "Peça que a pessoa organize a ordem de ação e justifique.",
      ],
      criterios: ["Critério lógico", "Coerência", "Justificativa", "Clareza"],
      erros: ["Escolher sem explicar", "Ignorar impacto", "Misturar urgência com preferência"],
      variacoes: ["Permitir resposta por escrito", "Usar cartões para ordenar"],
      nota: "O mais importante é a lógica usada, não apenas a resposta final.",
    },
    {
      titulo: "Resolução de Caso com Dados Simples",
      objetivo: "Avaliar análise e interpretação de informações.",
      participantes: "Individual ou dupla.",
      tempo: "15 minutos.",
      materiais: ["Tabela simples ou cenário com números"],
      passos: [
        "Apresente um caso com poucos dados.",
        "Peça conclusão e justificativa objetiva.",
      ],
      criterios: ["Leitura correta dos dados", "Inferência", "Consistência", "Objetividade"],
      erros: ["Tirar conclusão sem base", "Ignorar dado relevante", "Se perder na explicação"],
      variacoes: ["Uso de rascunho", "Apresentação em tópicos"],
      nota: "Procure raciocínio estruturado e não apenas velocidade.",
    },
  ],
  "Proatividade": [
    {
      titulo: "O Problema Não Avisado",
      objetivo: "Avaliar iniciativa, leitura de contexto e ação responsável sem depender de ordens detalhadas.",
      participantes: "Individual ou grupo.",
      tempo: "20 a 30 minutos.",
      materiais: ["Cenário-problema impresso", "Caneta", "Quadro ou papel"],
      passos: [
        "Explique que a atividade simula uma situação real de trabalho.",
        "Entregue um cenário com problema implícito e poucas instruções.",
        "Pergunte apenas: como você lidaria com isso?",
        "Dê de 5 a 8 minutos para análise.",
        "Peça apresentação em ordem de prioridade.",
        "Faça perguntas complementares sobre urgência, risco e autonomia.",
      ],
      criterios: ["Identificação do problema", "Iniciativa", "Priorização", "Responsabilidade"],
      erros: ["Esperar instruções detalhadas", "Agir sem critério", "Focar no secundário"],
      variacoes: ["Resposta falada, escrita ou visual", "Tempo extra de organização"],
      nota: "Observe equilíbrio entre autonomia, prudência e foco no que realmente importa.",
    },
    {
      titulo: "Melhoria de Processo em 15 Minutos",
      objetivo: "Avaliar percepção de melhoria e ação prática.",
      participantes: "Individual ou grupo.",
      tempo: "25 a 35 minutos.",
      materiais: ["Descrição de um processo com falhas", "Papel", "Caneta"],
      passos: [
        "Apresente um processo simples com falhas visíveis.",
        "Peça sugestões práticas de melhoria.",
        "Pergunte o que pode ser melhorado agora, o que depende de alinhamento e como medir resultado.",
        "Reserve tempo para apresentação e perguntas finais.",
      ],
      criterios: ["Percepção de oportunidades", "Ação prática", "Visão de dono", "Acompanhamento"],
      erros: ["Reclamar sem propor", "Sugerir mudança irreal", "Ignorar medição"],
      variacoes: ["Entrega em tópicos escritos", "Fluxograma em vez de apresentação oral"],
      nota: "Procure evidências de atitude concreta e pensamento de implementação.",
    },
  ],
  "Fit Cultural": [
    {
      titulo: "Decisões em Cenários de Valores",
      objetivo: "Avaliar aderência comportamental ao ambiente e aos valores da empresa.",
      participantes: "Individual.",
      tempo: "15 minutos.",
      materiais: ["Cenários com dilemas simples"],
      passos: [
        "Apresente situações que exigem decisão entre caminhos diferentes.",
        "Peça que a pessoa diga o que faria e por quê.",
        "Compare com os valores e comportamentos desejados pela empresa.",
      ],
      criterios: ["Coerência com valores", "Critério de decisão", "Maturidade", "Consistência"],
      erros: ["Responder só para agradar", "Ficar genérico", "Não sustentar a justificativa"],
      variacoes: ["Resposta oral ou escrita", "Tempo breve de reflexão antes de responder"],
      nota: "Aderência cultural não é parecer igual a todos, e sim agir de forma compatível com o ambiente.",
    },
    {
      titulo: "Rituais e Ambiente de Trabalho",
      objetivo: "Avaliar compatibilidade com estilo de trabalho e convivência.",
      participantes: "Individual.",
      tempo: "10 a 15 minutos.",
      materiais: ["Descrição do contexto da equipe"],
      passos: [
        "Descreva o ambiente da equipe e os rituais mais comuns.",
        "Pergunte como a pessoa se sentiria nesse contexto e como se adaptaria.",
      ],
      criterios: ["Autopercepção", "Compatibilidade", "Flexibilidade", "Sinceridade"],
      erros: ["Responder no automático", "Não demonstrar reflexão", "Fingir aderência total sem coerência"],
      variacoes: ["Formato de conversa guiada", "Resposta em tópicos"],
      nota: "Observe alinhamento realista entre perfil e cultura.",
    },
  ],
  "Resiliência e Estresse": [
    {
      titulo: "Pressão com Mudança de Cenário",
      objetivo: "Avaliar reação diante de pressão e imprevisto.",
      participantes: "Individual ou grupo.",
      tempo: "15 a 20 minutos.",
      materiais: ["Caso com mudança repentina"],
      passos: [
        "Apresente uma tarefa em andamento.",
        "No meio da atividade, mude uma condição importante.",
        "Observe reação, reorganização e estabilidade emocional.",
      ],
      criterios: ["Controle emocional", "Adaptação", "Priorização", "Persistência"],
      erros: ["Travamento total", "Irritação sem controle", "Perda completa de foco"],
      variacoes: ["Aviso prévio de que haverá mudança", "Tempo curto de reorganização"],
      nota: "Procure equilíbrio entre emoção, ação e recuperação.",
    },
    {
      titulo: "Fila de Prioridades sob Pressão",
      objetivo: "Avaliar organização em ambiente exigente.",
      participantes: "Individual.",
      tempo: "10 minutos.",
      materiais: ["Lista de demandas simultâneas"],
      passos: [
        "Entregue várias demandas urgentes ao mesmo tempo.",
        "Peça ordem de ação com justificativa.",
      ],
      criterios: ["Calma", "Lógica", "Foco", "Capacidade de resposta"],
      erros: ["Agir no impulso", "Perder visão do todo", "Não justificar"],
      variacoes: ["Resposta em tópicos", "Uso de quadro visual"],
      nota: "Resiliência aparece na forma como a pessoa reorganiza o raciocínio sob tensão.",
    },
  ],
  "Organização e Tempo": [
    {
      titulo: "Planejamento de Semana Crítica",
      objetivo: "Avaliar organização, priorização e gestão do tempo.",
      participantes: "Individual.",
      tempo: "15 minutos.",
      materiais: ["Lista de tarefas", "Agenda fictícia"],
      passos: [
        "Entregue uma semana com várias demandas e conflitos de horário.",
        "Peça um plano de execução com justificativa.",
      ],
      criterios: ["Priorização", "Planejamento", "Sequência lógica", "Viabilidade"],
      erros: ["Agenda impossível", "Ignorar urgência", "Não prever acompanhamento"],
      variacoes: ["Resposta em grade visual", "Rascunho livre antes da resposta final"],
      nota: "Observe se a pessoa organiza pensando em prazo, impacto e capacidade real.",
    },
    {
      titulo: "Rotina com Interrupções",
      objetivo: "Avaliar capacidade de manter organização com imprevistos.",
      participantes: "Individual.",
      tempo: "10 a 15 minutos.",
      materiais: ["Cenário com interrupções"],
      passos: [
        "Descreva uma rotina com interrupções e prioridades concorrentes.",
        "Peça que a pessoa diga como estruturaria o dia.",
      ],
      criterios: ["Organização", "Flexibilidade", "Critério", "Controle"],
      erros: ["Responder de forma caótica", "Ignorar pausas e acompanhamento", "Não priorizar"],
      variacoes: ["Mapa do dia em tópicos", "Resposta oral com apoio escrito"],
      nota: "Boa organização combina estrutura e adaptação.",
    },
  ],
  "Negociação e Persuasão": [
    {
      titulo: "Conversa de Alinhamento Difícil",
      objetivo: "Avaliar influência, escuta e construção de acordo.",
      participantes: "Dupla ou individual com avaliador.",
      tempo: "15 minutos.",
      materiais: ["Cenário de conflito leve"],
      passos: [
        "Apresente uma situação em que a pessoa precisa alinhar expectativas com alguém resistente.",
        "Observe escuta, argumentação e busca de acordo viável.",
      ],
      criterios: ["Escuta", "Argumentação", "Flexibilidade", "Construção de acordo"],
      erros: ["Forçar", "Interromper", "Não considerar o outro lado"],
      variacoes: ["Papel invertido", "Resposta escrita com estratégia antes da simulação"],
      nota: "Negociação forte equilibra firmeza com leitura do outro.",
    },
    {
      titulo: "Venda de Ideia Interna",
      objetivo: "Avaliar capacidade de convencer com clareza e lógica.",
      participantes: "Individual.",
      tempo: "10 minutos.",
      materiais: ["Tema ou proposta simples"],
      passos: [
        "Peça que a pessoa apresente uma ideia e tente convencer o avaliador.",
        "Observe clareza, estrutura e adaptação da fala.",
      ],
      criterios: ["Clareza", "Persuasão", "Leitura do interlocutor", "Sustentação da ideia"],
      erros: ["Falar sem estrutura", "Ignorar objeção", "Ser agressivo ou passivo demais"],
      variacoes: ["Apresentação com tópicos", "Objeções progressivas do avaliador"],
      nota: "Persuasão boa não é pressão; é construção de entendimento.",
    },
  ],
  "Empatia e Escuta": [
    {
      titulo: "Escuta com Reenquadramento",
      objetivo: "Avaliar capacidade de ouvir, compreender e responder com sensibilidade.",
      participantes: "Dupla ou individual com avaliador.",
      tempo: "10 a 15 minutos.",
      materiais: ["Situação de conversa"],
      passos: [
        "Apresente uma situação em que alguém expõe dificuldade.",
        "Peça que a pessoa escute e responda.",
        "Observe se ela compreende antes de propor solução.",
      ],
      criterios: ["Escuta ativa", "Empatia", "Clareza", "Adequação da resposta"],
      erros: ["Interromper", "Responder no automático", "Julgar cedo demais"],
      variacoes: ["Resposta escrita primeiro", "Tempo curto de reflexão"],
      nota: "Empatia aparece na forma de ouvir, validar e responder com respeito.",
    },
    {
      titulo: "Leitura de Necessidade do Cliente Interno",
      objetivo: "Avaliar compreensão da necessidade antes da ação.",
      participantes: "Individual.",
      tempo: "10 minutos.",
      materiais: ["Caso simples"],
      passos: [
        "Descreva uma demanda trazida por outra área.",
        "Peça que a pessoa diga como entenderia a real necessidade antes de agir.",
      ],
      criterios: ["Escuta", "Perguntas de aprofundamento", "Compreensão", "Postura colaborativa"],
      erros: ["Supor demais", "Não investigar", "Responder sem entender"],
      variacoes: ["Formato oral ou em tópicos", "Checklist de perguntas"],
      nota: "Escuta qualificada reduz ruído e melhora a decisão.",
    },
  ],
};

export function buildMentorDinamicasReport(
  session: MentorDinamicasSession
): string {
  const categoria = session.categoria ?? "Categoria não identificada";
  const dynamics = session.categoria
    ? DYNAMICS_BY_CATEGORY[session.categoria]
    : [];

  const escapeHtml = (value: string) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const dataAtual = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const renderDynamicBlocks = dynamics
    .map((item, index) => {
      return `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin-bottom: 28px; box-shadow: 0 2px 6px rgba(15,23,42,0.04);">
      
      <!-- CABEÇALHO DA DINÂMICA -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 6px; text-transform: uppercase; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
            Dinâmica ${index + 1}
          </span>
          <h3 style="font-size: 18px; font-weight: 800; color: #0f172a; margin: 0;">
            ${escapeHtml(item.titulo)}
          </h3>
        </div>
        <span style="font-size: 12px; font-weight: 600; color: #0284c7; background: #eff6ff; padding: 3px 10px; border-radius: 12px; border: 1px solid #bfdbfe;">
          ${escapeHtml(item.tempo)}
        </span>
      </div>

      <!-- GRID DE PARÂMETROS DA ATIVIDADE -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 20px;">
        <div>
          <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin: 0 0 2px;">Objetivo Central</p>
          <p style="font-size: 13px; font-weight: 600; color: #0f172a; margin: 0;">${escapeHtml(item.objetivo)}</p>
        </div>
        <div>
          <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin: 0 0 2px;">Participantes</p>
          <p style="font-size: 13px; font-weight: 600; color: #0f172a; margin: 0;">${escapeHtml(item.participantes)}</p>
        </div>
        <div>
          <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin: 0 0 2px;">Materiais &amp; Recursos</p>
          <p style="font-size: 13px; color: #334155; margin: 0;">${escapeHtml(item.materiais.join(", "))}</p>
        </div>
      </div>

      <!-- PASSO A PASSO EXECUTIVO -->
      <div style="margin-bottom: 20px;">
        <h4 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 12px; text-transform: uppercase; letter-spacing: 0.5px;">
          Passo a Passo de Aplicação
        </h4>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${item.passos
            .map(
              (step, stepIdx) => `
            <div style="display: flex; align-items: flex-start; gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px;">
              <span style="display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 50%; background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 700; shrink: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
                ${stepIdx + 1}
              </span>
              <p style="font-size: 13px; color: #1e293b; margin: 0; line-height: 1.5;">
                ${escapeHtml(step)}
              </p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <!-- CRITÉRIOS DE AVALIAÇÃO (RÉGUA 1 A 5) -->
      <div style="margin-bottom: 20px;">
        <h4 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 10px; text-transform: uppercase; letter-spacing: 0.5px;">
          Critérios Específicos de Observação (Escala 1 a 5)
        </h4>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${item.criterios
            .map(
              (crit) => `
            <span style="background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; font-size: 12px; font-weight: 600; padding: 5px 12px; border-radius: 16px; display: inline-block; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
              • ${escapeHtml(crit)}
            </span>
          `
            )
            .join("")}
        </div>
      </div>

      <!-- CARDS LADO A LADO: ERROS COMUNS E VARIAÇÕES INCLUSIVAS -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 16px;">
        
        <!-- CARD: ERROS COMUNS / SINAIS DE ALERTA -->
        <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 14px 16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #92400e; margin: 0 0 6px; letter-spacing: 0.5px;">
            Sinais de Alerta / Comportamentos Disfuncionais
          </p>
          <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #92400e; line-height: 1.6;">
            ${item.erros.map((err) => `<li>${escapeHtml(err)}</li>`).join("")}
          </ul>
        </div>

        <!-- CARD: VARIAÇÕES INCLUSIVAS / ADAPTAÇÕES -->
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-left: 4px solid #0284c7; border-radius: 8px; padding: 14px 16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #0369a1; margin: 0 0 6px; letter-spacing: 0.5px;">
            Variações Inclusivas &amp; Acessibilidade
          </p>
          <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #0369a1; line-height: 1.6;">
            ${item.variacoes.map((v) => `<li>${escapeHtml(v)}</li>`).join("")}
          </ul>
        </div>

      </div>

      <!-- NOTAS PARA O AVALIADOR -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #64748b; border-radius: 8px; padding: 12px 16px;">
        <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #475569; margin: 0 0 4px; letter-spacing: 0.5px;">
          Evidências Práticas a Registrar
        </p>
        <p style="font-size: 13px; color: #334155; margin: 0; line-height: 1.5;">
          ${escapeHtml(item.nota)}
        </p>
      </div>

    </div>
      `;
    })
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
    <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #94a3b8 !important; margin: 0 0 8px; font-weight:600; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      METODOLOGIA DE AVALIAÇÃO PRÁTICA • R&amp;S E DESENVOLVIMENTO DE LIDERANÇAS
    </p>
    <h1 style="font-size: 28px; font-weight: 800; margin: 0 0 6px; color: #ffffff !important; letter-spacing: -0.5px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Guia Executivo de Dinâmicas de Grupo
    </h1>
    <p style="font-size: 18px; font-weight: 600; color: #38bdf8 !important; margin: 0 0 16px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Eixo de Avaliação: ${escapeHtml(categoria)}
    </p>
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; background: #0284c7 !important; color: #ffffff !important; font-size: 12px; font-weight: 700; padding: 4px 14px; border-radius: 20px; letter-spacing: 0.5px; text-transform: uppercase; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
        Roteiros Homologados • Observação Comportamental
      </span>
    </div>
    <p style="font-size: 13px; color: #cbd5e1 !important; margin: 0; font-weight: 400; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      Emitido em ${dataAtual} • Stacker Corporate Assessment
    </p>
  </div>

  <!-- CONTEXTO E METODOLOGIA -->
  <div style="background: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 8px; padding: 16px 20px; margin-bottom: 28px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #0369a1; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <strong>Diretriz Metodológica:</strong> Este instrumental estrutura roteiros práticos de simulação comportamental para mensurar a competência de <strong>${escapeHtml(categoria)}</strong>. As dinâmicas são desenhadas para revelar evidências factuais de atuação sob cenários controlados, garantindo critérios objetivos de pontuação, preservação da integridade do participante e adaptação inclusiva.
    </p>
  </div>

  <!-- QUADRO DE METADADOS / KPIS EXECUTIVOS -->
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 32px;">
    
    <div style="background: #eff6ff; border: 2px solid #0284c7; border-radius: 10px; padding: 14px 16px; text-align: center; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; color: #0284c7; margin: 0 0 4px; font-weight: 700;">Competência Foco</p>
      <p style="font-size: 16px; font-weight: 800; color: #0284c7; margin: 0;">${escapeHtml(categoria)}</p>
      <span style="font-size: 11px; color: #0369a1;">eixo comportamental</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Roteiros Disponíveis</p>
      <p style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 0;">${dynamics.length}</p>
      <span style="font-size: 11px; color: #64748b;">dinâmicas validadas</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Régua Avaliativa</p>
      <p style="font-size: 16px; font-weight: 800; color: #0f172a; margin: 0;">Escala 1 a 5</p>
      <span style="font-size: 11px; color: #64748b;">matriz BARS</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Tempo de Aplicação</p>
      <p style="font-size: 16px; font-weight: 800; color: #0f172a; margin: 0;">10 a 20 min</p>
      <span style="font-size: 11px; color: #64748b;">por atividade</span>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; text-align: center;">
      <p style="font-size: 11px; text-transform: uppercase; color: #64748b; margin: 0 0 4px; font-weight: 600;">Modalidade</p>
      <p style="font-size: 16px; font-weight: 800; color: #0f172a; margin: 0;">Híbrido</p>
      <span style="font-size: 11px; color: #64748b;">presencial ou remoto</span>
    </div>

  </div>

  <!-- SEÇÃO 1: PROTOCOLO DE CONDUÇÃO E POSTURA DO FACILITADOR -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    1. Protocolo de Condução &amp; Diretrizes do Facilitador
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Normas de governança para aplicação ética, transparente e livre de constrangimento.
  </p>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-bottom: 32px;">
    
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px;">
      <p style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 4px;">1. Propósito Transparente</p>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Apresente as regras com clareza antes de iniciar. O candidato precisa entender o objetivo prático do exercício.
      </p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px;">
      <p style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 4px;">2. Zero Constrangimento</p>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Preserve a dignidade e a integridade de todos. Dinâmicas de pressão emocional ou pegadinhas são terminantemente vedadas.
      </p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px;">
      <p style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 4px;">3. Inclusão &amp; Múltiplos Canais</p>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Permita diferentes formatos de resposta (fala, texto ou desenho) quando a habilidade essencial não for puramente oratória.
      </p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px;">
      <p style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 0 0 4px;">4. Registro Factual</p>
      <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.5;">
        Anotar comportamentos observáveis: o que a pessoa disse, como reagiu e qual decisão tomou, evitando achismos subjetivos.
      </p>
    </div>

  </div>

  <!-- SEÇÃO 2: ROTEIROS DE DINÂMICAS -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    2. Roteiros Detalhados de Dinâmicas
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 18px; line-height: 1.5;">
    Atividades estruturadas com foco na avaliação da competência <strong>${escapeHtml(categoria)}</strong>.
  </p>

  ${renderDynamicBlocks}

  <!-- SEÇÃO 3: RÉGUA DE PONTUAÇÃO PADRONIZADA (BARS 1 A 5) -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    3. Régua de Pontuação Padronizada (Escala BARS 1 a 5)
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Diretriz de calibração para atribuição de notas de 1 a 5 com base em comportamentos factuais observados.
  </p>

  <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 32px;">
    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
      <thead>
        <tr style="background: #0f172a; color: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; width: 80px; text-align: center;">Nível</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px; width: 140px;">Classificação</th>
          <th style="padding: 12px 16px; font-weight: 700; text-transform: uppercase; font-size: 11px;">Comportamento Típico Observado</th>
        </tr>
      </thead>
      <tbody>
        <tr style="background: #ffffff; border-top: 1px solid #e2e8f0;">
          <td style="padding: 12px 16px; text-align: center; font-weight: 800; color: #ef4444;">1</td>
          <td style="padding: 12px 16px; font-weight: 700; color: #ef4444;">Não Demonstra</td>
          <td style="padding: 12px 16px; color: #475569;">Apresenta bloqueio evidente, postura desestruturada ou atitudes contrárias à competência requerida.</td>
        </tr>
        <tr style="background: #f8fafc; border-top: 1px solid #e2e8f0;">
          <td style="padding: 12px 16px; text-align: center; font-weight: 800; color: #f59e0b;">2</td>
          <td style="padding: 12px 16px; font-weight: 700; color: #f59e0b;">Em Desenvolvimento</td>
          <td style="padding: 12px 16px; color: #475569;">Demonstra a competência de forma hesitante, inconsistente ou apenas quando provocado pelo facilitador.</td>
        </tr>
        <tr style="background: #ffffff; border-top: 1px solid #e2e8f0;">
          <td style="padding: 12px 16px; text-align: center; font-weight: 800; color: #0284c7;">3</td>
          <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">Adequado / Esperado</td>
          <td style="padding: 12px 16px; color: #475569;">Atende ao padrão corporativo com segurança, autonomia e consistência durante todo o exercício.</td>
        </tr>
        <tr style="background: #f8fafc; border-top: 1px solid #e2e8f0;">
          <td style="padding: 12px 16px; text-align: center; font-weight: 800; color: #10b981;">4</td>
          <td style="padding: 12px 16px; font-weight: 700; color: #10b981;">Avançado</td>
          <td style="padding: 12px 16px; color: #475569;">Destaca-se positivamente, facilita a atuação dos demais participantes e mantém alto nível de clareza e entrega.</td>
        </tr>
        <tr style="background: #ffffff; border-top: 1px solid #e2e8f0;">
          <td style="padding: 12px 16px; text-align: center; font-weight: 800; color: #8b5cf6;">5</td>
          <td style="padding: 12px 16px; font-weight: 700; color: #8b5cf6;">Excepcional / Modelo</td>
          <td style="padding: 12px 16px; color: #475569;">Atuação fora da curva; demonstra maestria natural, eleva a barra do grupo e serve como referência executiva.</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- SEÇÃO 4: MITIGAÇÃO DE VIESES E CALIBRAÇÃO -->
  <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 32px 0 6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">
    4. Mitigação de Vieses Cognitivos do Avaliador
  </h2>
  <p style="font-size: 13px; color: #64748b; margin: 0 0 16px; line-height: 1.5;">
    Cuidados essenciais para manter a imparcialidade e a conformidade técnica da avaliação.
  </p>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 32px;">
    
    <!-- CARD: BOAS PRÁTICAS -->
    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #10b981; border-radius: 10px; padding: 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #166534; margin: 0 0 4px; letter-spacing: 0.5px;">Boas Práticas de Calibração</p>
      <h3 style="font-size: 15px; font-weight: 700; color: #14532d; margin: 0 0 10px;">Postura Recomendada</h3>
      <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #166534; line-height: 1.7;">
        <li>Conduza a avaliação com múltiplos observadores sempre que possível para cruzar percepções.</li>
        <li>Avalie o que a pessoa efetivamente fez, e não o que você presume que ela faria.</li>
        <li>Considere a evolução do participante ao longo das etapas da dinâmica.</li>
      </ul>
    </div>

    <!-- CARD: VIESES A EVITAR -->
    <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 10px; padding: 20px; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important;">
      <p style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #92400e; margin: 0 0 4px; letter-spacing: 0.5px;">Vieses Comuns</p>
      <h3 style="font-size: 15px; font-weight: 700; color: #78350f; margin: 0 0 10px;">Armadilhas a Evitar</h3>
      <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #92400e; line-height: 1.7;">
        <li><strong>Efeito Halo/Horn:</strong> Não permita que uma característica pontual contamine toda a nota do candidato.</li>
        <li><strong>Viés de Afinidade:</strong> Evite favorecer participantes cujo estilo de comunicação seja semelhante ao seu.</li>
        <li><strong>Confundir Extroversão com Competência:</strong> Participantes comunicativos nem sempre entregam os melhores resultados.</li>
      </ul>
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
