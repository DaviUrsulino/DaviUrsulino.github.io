# Portfólio Davi Ursulino — Requisitos (Fase 1)

Data: 2026-11-07. Estado: rascunho, aguardando validação do Davi.

## Problema
Davi não tem portfólio. Portfólios comuns são lista de cards com print e link — não mostram *como* o sistema funciona. Os projetos dele são majoritariamente pipelines (entrada → etapas → saída), e o valor está justamente no fluxo.

## Requisito de negócio
- RN-B1: Abrir porta para estágio/emprego dev (recrutador técnico).
- RN-B2: Abrir porta para cliente/freela (automação com IA, sites, vídeo).

## Requisito de usuário
- Recrutador entende em < 1 min o nível de engenharia (arquitetura, ADR, testes).
- Cliente entende o que cada projeto *faz* e consegue entrar em contato.

## Requisito de produto
### Funcionais
- RF01: Home como voo 3D sobre Brasília guiado pelo scroll (ADR 0002).
- RF02: Seção de projetos em destaque; cada um com **pipeline animado no scroll**: as etapas aparecem uma a uma, com nome, ferramenta e artefato produzido.
- RF03: Grade secundária para os demais projetos (card simples, sem pipeline).
- RF04: Cada projeto mostra papel do Davi, stack, link (repo público / site no ar) quando existir.
- RF05: Seção sobre/stack e contato (e-mail, GitHub, LinkedIn).
- RF06: Seção **Caderno** (segundo cérebro): grafo das notas acadêmicas do Obsidian (Requisitos, UML, Testes, Qualidade, Metodologias) ligadas aos projetos onde cada conceito foi aplicado. Ex.: MoSCoW → DoaNet e este portfólio; ADR → Podcut; dublês de teste → Arquivo Sombrio.

### Não funcionais
- RNF01 Desempenho: LCP < 2,5 s em 4G; cenas 3D carregadas sob demanda (lazy) e pausadas fora da viewport.
- RNF02 Acessibilidade: `prefers-reduced-motion` troca animação por estado final estático; contraste AA; navegável por teclado.
- RNF03 Responsivo: pipeline vira vertical no celular.
- RNF04 Design: sem "cara de IA" — validado por `/impeccable critique` e `/impeccable audit`.
- RNF05 Segurança: site estático, sem segredo no cliente, sem formulário com backend no V1.

### Regras de negócio
- RB01: Repo privado pode ser citado por nome e fluxo, **nunca** com código, chave, cliente ou dado sensível. (Confirmado pelo Davi em 2026-11-07.)
- RB03: Caderno usa só notas acadêmicas/técnicas curadas. Nunca notas de renda, negócio, clientes ou pessoais (`Modelos de Renda`, `Ideias de Negócio`, `01-projects/*` de cliente).
- RB04: Podcut e Editor Viral aparecem como "desenvolvido por mim no trabalho" — Davi construiu praticamente tudo.
- RB02: Nenhum número/métrica inventado. Só o que estiver documentado nos repos.

## MoSCoW
- **Must:** hero, 7 projetos com pipeline animado, grade secundária, contato, responsivo, reduced-motion.
- **Should:** seção Caderno (RF06), página de detalhe por projeto (case study), modo PT/EN.
- **Could:** vídeo curto real de cada produto rodando; easter egg 3D.
- **Won't (agora):** blog, CMS, formulário com backend.

## Projetos
Fonte: GitHub do Davi + orgs. Excluídos: MD2, BMVC, Petshop, Atividade-Senai.

Final (15 projetos, todos com página própria e pipeline):
- Em destaque no voo, um monumento cada: Arquivo Sombrio, Bicho Solto, Podcut, Desilenciar, Editor Viral, Pixel Guerra.
- Ponte JK: Estúdio Dark, Concurseiro DF, Prospector de Leads, Vitral, Pixel Guerra. Fabrika é destaque no Alvorada.
- UnB: DoaNet, InfoSchool, Operia.
- Fora: persona-venda-pipeline e gustavo-cerbasi (dado de cliente/terceiro), ETS-ia e E-Commerce-Gamer (sem conteúdo), angular-crud-api (exercício).

Repos fora da conta pessoal: `podcut-org/Podcut`, `mdsreq-fga-unb/REQ-2026.1-T01-DoaNet`, `unb-mds/2025-2-InfoSchool`.
