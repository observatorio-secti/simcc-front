# 0015. Construtor de tabelas

- **Status:** aceita
- **Data:** 2026-12-19
- **Relação:** exceção à [0006](0006-sem-exportacao-csv.md); coerente com a [0008](0008-autenticacao.md) e com a [0013](0013-csv-dos-graficos-da-maria.md)

## Contexto

A 0006 tirou a exportação do front e disse o que faltava para voltar: uma rota no backend com streaming, teto de linhas e regras de achatamento por entidade. A demanda voltou como pedido recorrente de tabelas sob medida (ex.: artigos por Qualis de cada programa, com colunas extras). Em vez de uma tabela fixa por pedido, a pessoa monta a sua: grão (o que é cada linha), colunas de um catálogo fechado, filtros e janela de anos.

## Decisão

- A página **Exportar dados** (`/exportar-dados`) é pública. Catálogo (`GET /v2/datasets/catalog`) e prévia (`POST /v2/datasets/preview`, até 50 linhas e o total) são públicos no simcc-back.
- A **exportação é gerada no backend**, com teto de linhas (XLSX até 100 mil) e regras de achatamento por grão. É o que a 0006 exigia. O front não monta arquivo nem pagina listagens.
- **Só admin exporta.** O botão chama `POST <simcc-admin>/datasets/exports` com o token do IdP (`is_admin` de `GET /me`). O token continua indo só ao simcc-admin; o simcc-back segue público e sem token (0008). A resposta traz um link público de download, válido por 24 h e compartilhável.
- Formatos: XLSX, CSV (ZIP com `;` e BOM, o formato da 0013) e Parquet.
- A configuração (grão, colunas, filtros, janela, ordenação) fica nos search params da rota (0002). O mesmo serializador, em `src/entities/dataset/`, alimenta o link "Abrir no construtor" do bloco `dataset` da MarIA.

## Consequências

- A 0006 continua valendo para buscas, listagens e perfis: nada de "Baixar resultado" nessas telas. A exceção é só o construtor.
- Nenhuma agregação no front: a prévia e o arquivo vêm do backend. Somar linhas de grãos coletivos repete coautorias; os avisos do catálogo aparecem na tela.
- Quem não é admin vê a prévia e a nota "Exportação disponível para administradores".
- A MarIA não gera arquivo: monta a spec, mostra uma prévia curta e leva ao construtor.
