import { createRootRoute, createRoute } from '@tanstack/react-router';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ConversationBlock } from '@/entities/conversation/model';
import { MessageBlocks } from '@/features/maria/components/message-blocks';
import { renderRoute } from './render-route';

const datasetBlock = {
  type: 'dataset',
  title: 'Artigos por pesquisador',
  source: 'simcc',
  spec: {
    grain: 'researcher',
    columns: ['name', 'articles'],
    filters: { collection: ['simcc'], area: ['Linguística, Letras e Artes'] },
    window: { year_start: 2021, year_end: 2024 },
    sort: { key: 'articles', order: 'desc' },
  },
  columns: [
    { key: 'name', label: 'Nome', type: 'string' },
    { key: 'articles', label: 'Artigos', type: 'integer' },
  ],
  rows: [
    { name: 'Ana Maria Silva', articles: 1200 },
    { name: 'Bruno Costa', articles: 3 },
  ],
  total_rows: 4321,
  notices: ['Somar linhas repete produções em coautoria.'],
};

async function renderBlocks(blocks: unknown[]) {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <MessageBlocks blocks={blocks as ConversationBlock[]} />,
  });
  return renderRoute('/', { routeTree: rootRoute.addChildren([indexRoute]) });
}

describe('bloco dataset da MarIA', () => {
  it('mostra título, total, tabela curta, avisos e o link para o construtor', async () => {
    await renderBlocks([datasetBlock]);

    expect(
      await screen.findByText('Artigos por pesquisador'),
    ).toBeInTheDocument();
    expect(screen.getByText('4.321')).toBeInTheDocument();
    expect(screen.getByText(/Mostrando as primeiras 2/)).toBeInTheDocument();
    expect(screen.getByText('Ana Maria Silva')).toBeInTheDocument();
    expect(screen.getByText('1.200')).toBeInTheDocument();
    expect(
      screen.getByText('Somar linhas repete produções em coautoria.'),
    ).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /Abrir no construtor/ });
    const url = new URL(link.getAttribute('href') ?? '', 'http://x.test');
    expect(url.pathname).toMatch(/\/exportar-dados$/);
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      grain: 'researcher',
      columns: 'name~articles',
      area: 'Linguística, Letras e Artes',
      year_start: '2021',
      year_end: '2024',
      sort_by: 'articles',
    });
  });

  it('ignora bloco inválido, como os tipos desconhecidos', async () => {
    await renderBlocks([
      { ...datasetBlock, spec: { grain: 'nada', columns: [] } },
      { type: 'text', text: 'Resposta' },
    ]);

    expect(await screen.findByText('Resposta')).toBeInTheDocument();
    expect(
      screen.queryByText('Artigos por pesquisador'),
    ).not.toBeInTheDocument();
  });
});
