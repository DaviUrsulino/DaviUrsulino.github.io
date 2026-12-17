# ADR 0002 — Home como voo sobre Brasília

Data: 2026-11-07 · Estado: aceito (substitui a home "mapa de peças abstratas" da 0001)

## Contexto
A home com peças geométricas sobre fundo claro foi rejeitada pelo Davi: parecia "site", sem atmosfera, e as formas pareciam brinquedo. O protótipo anterior (Brasília ao entardecer, câmera guiada pelo scroll, espelho d'água) foi o que mais funcionou. Faltava conteúdo sobre quem ele é.

## Decisão
1. A home é um **voo guiado pelo scroll** sobre um Plano Piloto procedural (sem modelos baixados). Começa no alto, vendo o avião da cidade, e desce de monumento em monumento.
2. **Cada monumento é um capítulo** com conteúdo real:
   - Vista aérea: quem é o Davi.
   - Torre de TV (mirante): sobre, formação e experiência.
   - Rodoviária (o hub da cidade): índice de todos os projetos e rotas, o "escolha seu caminho".
   - Catedral, Palácio da Alvorada, Itamaraty, Museu Nacional, Ponte JK, Teatro Nacional: um projeto em destaque cada.
   - Superquadras: demais projetos.
   - UnB: acadêmico e Caderno.
   - Congresso / Praça dos Três Poderes, à noite com a cidade acesa: contato.
3. O céu vai da tarde à noite ao longo do voo; janelas acendem no fim.
4. Rótulos e textos ficam no DOM (acessível, traduzível), nunca dentro do WebGL. Resolve o erro do `<Html>` do drei com React 19.
5. Um mini-mapa do Plano Piloto fixo no canto mostra onde o visitante está e permite pular para qualquer capítulo (navegação não linear).
6. Páginas de projeto continuam rotas estáticas, no mesmo mundo escuro de entardecer.

## Consequências
- O conteúdo continua em `src/content/`, então o voo e as páginas leem a mesma fonte; testes de conteúdo seguem válidos.
- Cena pesada: instancing nas superquadras, DPR limitado, render pausado com a aba oculta, e fallback estático sem WebGL ou com `prefers-reduced-motion`.
- A cidade é palco, não tema: os capítulos falam do Davi, não de Brasília.
