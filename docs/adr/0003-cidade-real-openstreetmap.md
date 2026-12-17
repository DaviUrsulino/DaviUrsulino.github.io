# ADR 0003 — Cidade real a partir do OpenStreetMap

Data: 2026-11-08 · Estado: aceito (complementa a 0002)

## Contexto
A cidade procedural tinha posições inventadas: monumentos dentro uns dos outros, coisas no lago, proporções erradas. O Davi pediu Brasília "como se fosse real, cada coisa no seu lugar", e cogitou o Google Maps.

## Opções
- **Google Photorealistic 3D Tiles:** visual fotográfico, mas exige chave paga da conta Google exposta no cliente, custo por acesso e proíbe guardar os dados. Também não combina com o ciclo de dia e noite (a textura é uma foto de dia).
- **OpenStreetMap:** dado aberto (ODbL), com contorno de 31 mil prédios do Plano Piloto, quase todos com altura, além do lago, das vias e dos parques. Sem chave e sem custo. Exige atribuição.

## Decisão
1. Usar o OpenStreetMap. `scripts/build-city.py` lê uma exportação do Overpass e gera:
   - `public/city/buildings.bin`: prédios já extrudados, numa malha só, com UV de fachada em janelas reais (3 m × 3,2 m). Pesa cerca de 1,5 MB compactado.
   - `public/city/city.json`: lago, vias e parques.
   - `src/components/flight/city-data.ts`: posição real dos monumentos, ângulo do Eixo Monumental e contorno do lago para o mini-mapa.
2. Projeção equiretangular local centrada na Rodoviária, com 1 unidade = 10 m.
3. Os monumentos (Catedral, Congresso, Museu, Teatro, Torre de TV, Itamaraty, Alvorada, Planalto, STF, Panteão, Ponte JK, UnB) são modelados à mão, em escala real, na posição do OSM. O prédio do OSM correspondente é removido.
4. As janelas acendem à noite por shader (célula aleatória por janela), sem textura extra.
5. Atribuição "© colaboradores do OpenStreetMap" no rodapé.

## Consequências
- Tudo fica no lugar certo por construção. `tests/city.test.ts` garante que nenhum modelo invade outro, que nada cai no lago e que as cabeceiras da Ponte JK ficam em terra.
- Cena mais pesada (cerca de 260 mil vértices). Saiu o reflexo planar do lago, e a sombra acompanha a câmera com frustum pequeno.
- Atualizar a cidade = rodar o script de novo com uma exportação nova.
