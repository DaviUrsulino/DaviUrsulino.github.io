import type { L } from "./types";

/** Quem é o Davi: fonte é o currículo (nov/2026). Nada inventado. */
export const PROFILE = {
  name: "Davi Ursulino de Oliveira",
  bio: [
    {
      pt: "Estudo Engenharia de Software na UnB e trabalho construindo produto de verdade: SaaS, ferramentas internas, pipelines de IA e vídeo, jogos.",
      en: "I study Software Engineering at the University of Brasília and build real products: SaaS, internal tools, AI and video pipelines, games.",
    },
    {
      pt: "Gosto de pegar um processo manual e transformar em sistema. Começo pelo problema, registro as decisões, escrevo teste e só chamo de pronto quando funciona no navegador.",
      en: "I like taking a manual process and turning it into a system. I start from the problem, write down decisions, write tests, and only call it done when it works in the browser.",
    },
    {
      pt: "Transito entre banco de dados, backend, frontend, automação com IA e motor de jogo. Na prática: o mesmo projeto pode ter fila no RabbitMQ, interface em Next.js e um pipeline de vídeo que roda sozinho de madrugada.",
      en: "I move between databases, backends, frontends, AI automation and game engines. In practice, one project can have a RabbitMQ queue, a Next.js interface and a video pipeline that runs on its own overnight.",
    },
  ] satisfies L[],
  timeline: [
    { when: { pt: "desde 2026", en: "since 2026" }, what: { pt: "Estagiário de Tecnologia", en: "Technology Intern" }, where: "Estúdio Podcast Portátil / Viva Voz", detail: { pt: "Podcut, agentes de IA, prospecção B2B, pipeline de conteúdo, impressão 3D.", en: "Podcut, AI agents, B2B prospecting, content pipeline, 3D printing." } },
    { when: { pt: "2026 a 2027", en: "2026 to 2027" }, what: { pt: "Programador Full Stack (670h)", en: "Full Stack Developer (670h)" }, where: "SENAI-DF", detail: { pt: "Qualificação profissional, cursando.", en: "Professional qualification, in progress." } },
    { when: { pt: "2026", en: "2026" }, what: { pt: "Monitor de Compiladores", en: "Compilers teaching assistant" }, where: "UnB", detail: { pt: "Análise léxica e sintática, AST, interpretadores e testes.", en: "Lexing, parsing, ASTs, interpreters and tests." } },
    { when: { pt: "2024 a 2028", en: "2024 to 2028" }, what: { pt: "Bacharelado em Engenharia de Software", en: "B.Sc. in Software Engineering" }, where: "Universidade de Brasília", detail: { pt: "Requisitos, arquitetura, testes e qualidade de software.", en: "Requirements, architecture, testing and software quality." } },
  ],
  skills: [
    { group: { pt: "Desenvolvimento", en: "Development" }, items: ["TypeScript", "Python", "Java", "Dart", "React", "Next.js", "FastAPI", "Spring Boot", "Flutter", "Tailwind"] },
    { group: { pt: "Dados e infraestrutura", en: "Data and infrastructure" }, items: ["PostgreSQL", "MySQL", "MongoDB", "RabbitMQ", "Docker", "GitHub Actions", "CI/CD"] },
    { group: { pt: "IA, automação e mídia", en: "AI, automation and media" }, items: ["LLM APIs", "AI agents", "ffmpeg", "FFmpeg.wasm", "Remotion", "HyperFrames", "Whisper"] },
    { group: { pt: "Qualidade e produto", en: "Quality and product" }, items: ["Playwright", "pytest", "Vitest", "ADR", "UML", "MkDocs", "Scrum / Kanban"] },
    { group: { pt: "Jogos e 3D", en: "Games and 3D" }, items: ["Godot", "GDScript", "three.js", "Creality / 3D printing"] },
  ],
  languages: { pt: "Português nativo · Inglês intermediário alto", en: "Portuguese (native) · English (upper intermediate)" } satisfies L,
} as const;
