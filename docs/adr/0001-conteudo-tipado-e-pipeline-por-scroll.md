# ADR 0001 — Conteúdo tipado e pipeline animado por scroll

Data: 2026-11-07 · Estado: aceito

## Contexto
O portfólio precisa mostrar 7 projetos com pipeline animado (RF02), uma grade secundária (RF03) e um grafo de notas acadêmicas (RF06). A primeira versão tinha os projetos hardcoded dentro de `projects.tsx`, misturando dado e apresentação. Adicionar um projeto ou uma etapa exigiria mexer em JSX.

O site é estático (RNF05): não há backend, CMS nem usuário logado.

## Decisão
1. **Conteúdo como dado tipado** em `src/content/` (TypeScript puro, sem CMS). Modelo:

```
Project ◆── 1..* Stage          (composição: etapa não existe sem o projeto)
Project ◇── 0..* Tech           (agregação: tecnologia existe sem o projeto)
Project ──► Link                (repo, site no ar; opcional)
Note    ──── 0..* Project       (associação: conceito acadêmico aplicado em projetos)
FeaturedProject ──▷ Project     (generalização: destaque = projeto + pipeline + cena)
```

Stage = { id, label, tool, artifact (o que sai da etapa), kind: input | process | ai | output }.

2. **Um componente `Pipeline` genérico** desenha qualquer projeto a partir de `Stage[]`. O scroll (Motion `useScroll`) controla o progresso; cada etapa acende quando o progresso passa do seu limiar. Sem cena 3D por etapa: 3D fica no hero e em um elemento de destaque por projeto, carregado sob demanda.

3. **Notas do Caderno** são curadas à mão em `src/content/notes.ts` a partir do Obsidian. Não há leitura automática do vault (RB03: evita vazar nota privada).

4. Next.js com export estático (`output: "export"`).

## Consequências
- Adicionar projeto = adicionar objeto no array; tipagem garante que nenhum campo falta.
- Pipeline consistente entre projetos; identidade visual vem do design, não de animação sob medida por projeto.
- Curadoria manual do Caderno dá trabalho, mas é o preço de não vazar dado.
- `prefers-reduced-motion` resolvido num lugar só (`Pipeline` mostra todas as etapas acesas).
