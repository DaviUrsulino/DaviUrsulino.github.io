import type { Area, L, Note } from "./types";
import { PROJECTS } from "./projects";

const N = PROJECTS.length;

export const AREAS: Area[] = [
  { id: "ia-video", name: { pt: "IA & Vídeo", en: "AI & Video" }, blurb: { pt: "Pipelines que produzem e editam mídia sozinhos.", en: "Pipelines that produce and edit media on their own." } },
  { id: "sistemas", name: { pt: "Sistemas & Dados", en: "Systems & Data" }, blurb: { pt: "Backend, banco de dados, filas e APIs.", en: "Backends, databases, queues and APIs." } },
  { id: "produto", name: { pt: "Produto Web", en: "Web Product" }, blurb: { pt: "Produtos completos, do pagamento ao deploy.", en: "Complete products, from payments to deploy." } },
  { id: "jogos", name: { pt: "Jogos", en: "Games" }, blurb: { pt: "Física, regras e sensação de jogo.", en: "Physics, rules and game feel." } },
  { id: "academico", name: { pt: "Acadêmico", en: "Academic" }, blurb: { pt: "Engenharia de software aplicada na UnB.", en: "Software engineering applied at UnB." } },
];

/** "Comece por aqui": três projetos e o motivo de ver cada um. */
export const START: { slug: string; why: L }[] = [
  { slug: "podcut", why: { pt: "SaaS completo em produção: fila, IA, visão computacional e pagamento.", en: "A full SaaS in production: queue, AI, computer vision and payments." } },
  { slug: "fabrika", why: { pt: "Portal multi-cliente com IA de vídeo, 13 ADRs e auditorias de segurança e acessibilidade.", en: "A multi-client AI video portal with 13 ADRs and security and accessibility audits." } },
  { slug: "desilenciar", why: { pt: "Produto no ar que processa tudo no navegador, sem enviar o arquivo a servidor.", en: "A live product that processes everything in the browser, never uploading the file." } },
];

/** Conceitos do caderno acadêmico (Obsidian), curados à mão. */
export const NOTES: Note[] = [
  { id: "elicitacao", source: "Engenharia de Requisitos", title: { pt: "Elicitação", en: "Elicitation" }, body: { pt: "Perguntar pelo problema antes da solução. O cliente chega com desejo e frustração, não com requisito pronto.", en: "Ask about the problem before the solution. Clients arrive with wishes and frustrations, not ready requirements." } },
  { id: "moscow", source: "Engenharia de Requisitos", title: { pt: "MoSCoW", en: "MoSCoW" }, body: { pt: "Must, Should, Could, Won't. O Won't registrado evita que o escopo cresça escondido.", en: "Must, Should, Could, Won't. Writing down the Won'ts stops scope from creeping in silently." } },
  { id: "declaracao", source: "Engenharia de Requisitos", title: { pt: "Requisito em três níveis", en: "Three levels of requirements" }, body: { pt: "Negócio (por quê), usuário (o quê) e produto (como). Misturar os níveis gera requisito que ninguém consegue testar.", en: "Business (why), user (what) and product (how). Mixing the levels produces requirements nobody can test." } },
  { id: "verificacao", source: "Engenharia de Requisitos", title: { pt: "Verificação × validação", en: "Verification vs. validation" }, body: { pt: "Verificar é construir certo; validar é construir a coisa certa. Um sistema perfeito que ninguém usa falhou na validação.", en: "Verification is building it right; validation is building the right thing. A perfect system nobody uses failed validation." } },
  { id: "trabalho-real", source: "Engenharia de Requisitos", title: { pt: "Trabalho prescrito × real", en: "Prescribed vs. real work" }, body: { pt: "Observar como a pessoa faz hoje revela requisito que ela nunca diria em voz alta.", en: "Watching how people work today reveals requirements they would never say out loud." } },
  { id: "classes", source: "Arquitetura e Desenho de Software", title: { pt: "Composição × agregação", en: "Composition vs. aggregation" }, body: { pt: "Composição: a parte não existe sem o todo. Agregação: a parte sobrevive. A diferença decide o que apagar em cascata.", en: "Composition: the part cannot exist without the whole. Aggregation: the part survives. The difference decides what cascades on delete." } },
  { id: "componentes", source: "Arquitetura e Desenho de Software", title: { pt: "Diagrama de componentes", en: "Component diagrams" }, body: { pt: "Quem oferece e quem requer cada interface. Deixa claro onde um serviço pode ser trocado.", en: "Who provides and who requires each interface. It shows where a service can be swapped." } },
  { id: "sequencia", source: "Arquitetura e Desenho de Software", title: { pt: "Diagrama de sequência", en: "Sequence diagrams" }, body: { pt: "Para todo fluxo com mais de três passos entre usuário, sistema e serviço externo.", en: "For any flow with more than three steps between user, system and external service." } },
  { id: "estados", source: "Arquitetura e Desenho de Software", title: { pt: "Máquina de estados", en: "State machines" }, body: { pt: "Quando uma entidade passa por status (pedido, pixel, partida), os estados e transições viram contrato.", en: "When an entity moves through statuses (order, pixel, match), states and transitions become a contract." } },
  { id: "adr", source: "Arquitetura e Desenho de Software", title: { pt: "ADR", en: "ADR" }, body: { pt: "Contexto, decisão, consequência. A decisão fica escrita, não só na cabeça de quem tomou.", en: "Context, decision, consequence. The decision is written down, not only in someone's head." } },
  { id: "tdd", source: "Testes de Software", title: { pt: "TDD", en: "TDD" }, body: { pt: "Vermelho, verde, refatora. O teste vem antes e define o comportamento.", en: "Red, green, refactor. The test comes first and defines the behavior." } },
  { id: "dubles", source: "Testes de Software", title: { pt: "Dublês de teste", en: "Test doubles" }, body: { pt: "Trocar dependência lenta ou paga por um dublê deixa o teste rápido, determinístico e de graça.", en: "Swapping slow or paid dependencies for doubles makes tests fast, deterministic and free." } },
  { id: "seguranca", source: "Segurança de Software", title: { pt: "Segurança desde o design", en: "Security by design" }, body: { pt: "Segredo só no servidor, entrada validada, limite de taxa e dado pessoal tratado como tal.", en: "Secrets only on the server, validated input, rate limits and personal data treated as such." } },
  { id: "ageis", source: "Metodologias Ágeis", title: { pt: "Processo ágil", en: "Agile process" }, body: { pt: "Ciclos curtos, quadro visível, revisão de PR. Processo serve à equipe, não o contrário.", en: "Short cycles, a visible board, PR review. Process serves the team, not the other way round." } },
];

/** Interface do site. */
export const UI = {
  role: { pt: "Engenheiro de software", en: "Software engineer" },
  heroLine: {
    pt: "Construo sistemas completos e as máquinas que trabalham por eles.",
    en: "I build complete systems, and the machines that do the work for them.",
  },
  heroSub: {
    pt: "Web, backend, banco de dados, jogos, e pipelines de IA e vídeo que rodam em produção. Engenharia de Software na UnB.",
    en: "Web, backend, databases, games, and AI and video pipelines running in production. Software Engineering at the University of Brasília.",
  },
  explore: { pt: "Explore o mapa ou siga uma rota", en: "Explore the map or follow a route" },
  allProjects: { pt: "Todos os projetos", en: "All projects" },
  problem: { pt: "Problema", en: "Problem" },
  solution: { pt: "Solução", en: "Solution" },
  how: { pt: "Como funciona", en: "How it works" },
  decisions: { pt: "Decisões", en: "Decisions" },
  quality: { pt: "Qualidade", en: "Quality" },
  concepts: { pt: "Conceitos aplicados", en: "Concepts applied" },
  next: { pt: "Próximo caminho", en: "Next path" },
  role2: { pt: "Meu papel", en: "My role" },
  status: { pt: "Estado", en: "Status" },
  stack: { pt: "Stack", en: "Stack" },
  back: { pt: "Voltar ao mapa", en: "Back to the map" },
  notebook: { pt: "Caderno", en: "Notebook" },
  notebookLede: {
    pt: "O que estudo na faculdade vira prática. Cada conceito abaixo saiu do meu caderno e aparece em projetos reais.",
    en: "What I study becomes practice. Each concept below comes from my notes and shows up in real projects.",
  },
  contact: { pt: "Contato", en: "Contact" },
  contactLine: { pt: "Vamos construir algo.", en: "Let's build something." },
  contactSub: {
    pt: "Aberto a estágio e vaga júnior. Para negócios: me conta o processo manual que está tomando seu tempo e eu respondo com um caminho para automatizar.",
    en: "Open to internships and junior roles. For businesses: tell me the manual process eating your time and I will reply with a way to automate it.",
  },
  downloadCv: { pt: "Baixar currículo (PDF)", en: "Download résumé (PDF, Portuguese)" },
  sendEmail: { pt: "Mandar e-mail", en: "Send an email" },
  allProjectsToggle: { pt: `Ver os ${N} projetos por área`, en: `See all ${N} projects by area` },
  privateCode: { pt: "Código em repositório privado da empresa.", en: "Code lives in a private company repository." },
  proof: {
    pt: "Hoje: estagiário de tecnologia na Viva Voz, onde construí o Podcut, um SaaS em produção.",
    en: "Now: technology intern at Viva Voz, where I built Podcut, a SaaS in production.",
  },
  fly: { pt: "Role para sobrevoar", en: "Scroll to fly over" },
  aboutTitle: { pt: "Quem sou eu", en: "Who I am" },
  timeline: { pt: "Trajetória", en: "Path so far" },
  skills: { pt: "Ferramentas", en: "Tools" },
  languages: { pt: "Idiomas", en: "Languages" },
  hubTitle: { pt: "Comece por aqui", en: "Start here" },
  hubLede: {
    pt: `Três projetos que mostram bem como eu trabalho. Ou abra a lista e escolha qualquer um dos ${N}.`,
    en: `Three projects that show well how I work. Or open the list and pick any of the ${N}.`,
  },
  keepFlying: { pt: "Continuar o voo", en: "Keep flying" },
  seeProject: { pt: "Ver o projeto inteiro", en: "See the full project" },
  moreTitle: { pt: "Outros projetos", en: "More projects" },
  moreLede: {
    pt: "Menos vistosos, mesma engenharia: um estúdio de vídeo com portões de qualidade, um que lê editais com IA, dois que acham clientes sozinhos e um jogo pronto para lançar.",
    en: "Less flashy, same engineering: a video studio with quality gates, one that reads exam notices with AI, two that find clients on their own and a game ready to launch.",
  },
  academicTitle: { pt: "Na universidade", en: "At university" },
  academicLede: {
    pt: "Na UnB, engenharia de software é processo: requisito, modelo, teste. É aqui que o caderno nasce.",
    en: "At UnB, software engineering is process: requirements, models, tests. This is where the notebook comes from.",
  },
  youAreHere: { pt: "Você está em", en: "You are at" },
  cityMap: { pt: "Mapa do voo", en: "Flight map" },
  skip: { pt: "Pular para o conteúdo", en: "Skip to content" },
  langSwitch: { pt: "English", en: "Português" },
  reducedMotion: { pt: "Lista de projetos", en: "Project list" },
} satisfies Record<string, L>;

export const CONTACT = {
  email: "daviursulinodeoliveira@gmail.com",
  cv: "/cv/Davi-Ursulino-CV.pdf",
  github: "https://github.com/DaviUrsulino",
  linkedin: "https://www.linkedin.com/in/daviursulino/",
  instagram: "https://www.instagram.com/ursulino.ia/",
};
