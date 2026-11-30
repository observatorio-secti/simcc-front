# 0014. Análises agregadas no detalhe de programa e de instituição

- **Status:** aceita
- **Data:** 2026-11-30
- **Relação:** exceção à [0012](0012-indicadores-via-power-bi.md)

## Contexto

A 0012 deixou os indicadores nos painéis do Power BI e definiu que a plataforma não calcula indicadores próprios. A gestão pediu, para o detalhe de programa de pós-graduação e de instituição, gráficos que o Power BI não oferece filtrados pela entidade aberta: termos mais frequentes, principais periódicos, grandes áreas dos docentes, bolsas de produtividade e artigos por docente e estrato Qualis.

O protótipo desses gráficos calculava tudo no navegador, paginando todos os artigos do programa. Isso repetiria regra de negócio no front e pesaria em instituições com milhares de docentes.

## Decisão

- O detalhe de programa (`/pos-graduacao/$id`) e o de instituição (`/instituicoes/$id`) mostram uma seção "Análises" com gráficos de **agregados calculados pela API v2**: `/v2/metrics/terms`, as facetas `magazine_name`, `area` e `category_level`, e `include=qualis_counts` em `/v2/researcher` (com ordenação e paginação no servidor).
- **O front não agrega nada**: só desenha o que a API devolve. Nada de paginar uma listagem para somar no navegador.
- A seção começa recolhida e só busca os dados quando é aberta (`?analises=true` na URL).
- Indicadores consolidados e recortes oficiais continuam no Power BI, como diz a 0012.

## Consequências

- Mudar a regra de um agregado (stopwords, deduplicação de artigos, contagem Qualis) é mudança no `simcc-back`, sem deploy do front.
- Um gráfico novo nessa seção exige uma rota ou faceta agregada na v2 antes de entrar na tela.
- A faceta `magazine_name` agrupa por nome, não por ISSN: o mesmo periódico pode aparecer com grafias diferentes.
