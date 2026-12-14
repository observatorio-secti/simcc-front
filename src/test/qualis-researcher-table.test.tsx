import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { v2Fixtures } from '@/test/msw/fixtures';
import { simccV2Url } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';
import { QualisResearcherTable } from '@/entities/researcher/ui/qualis-researcher-table';

function renderTable() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <QualisResearcherTable scope={{ graduate_program_id: ['prog-1'] }} />
    </QueryClientProvider>,
  );
}

describe('QualisResearcherTable', () => {
  it('ordena no servidor e alterna a direção no segundo clique', async () => {
    const requests: URLSearchParams[] = [];
    const fixture = v2Fixtures['/researcher'];
    server.use(
      http.get(simccV2Url('/researcher'), ({ request }) => {
        requests.push(new URL(request.url).searchParams);
        return HttpResponse.json({
          ...fixture,
          data: fixture.data.map((researcher) => ({
            ...researcher,
            qualis_counts: {
              by_qualis: { A1: 2, not_rated: 1 },
              total: 3,
              citations: 40,
            },
          })),
        });
      }),
    );

    renderTable();

    expect(await screen.findAllByText('40')).not.toHaveLength(0);
    expect(requests[0]!.get('sort_by')).toBe('articles');
    expect(requests[0]!.get('sort_order')).toBe('desc');
    expect(requests[0]!.getAll('include')).toEqual(['qualis_counts']);
    expect(requests[0]!.getAll('graduate_program_id')).toEqual(['prog-1']);

    await userEvent.click(screen.getByRole('button', { name: 'Citações' }));
    await waitFor(() => {
      const last = requests.at(-1)!;
      expect(last.get('sort_by')).toBe('citations');
      expect(last.get('sort_order')).toBe('desc');
    });

    await userEvent.click(screen.getByRole('button', { name: /Citações/ }));
    await waitFor(() => {
      expect(requests.at(-1)!.get('sort_order')).toBe('asc');
    });
    expect(
      screen.getByRole('columnheader', { name: /Citações/ }),
    ).toHaveAttribute('aria-sort', 'ascending');
  });

  it('repassa year_start e year_end e volta para página 1 ao alterar o período', async () => {
    const requests: URLSearchParams[] = [];
    const fixture = v2Fixtures['/researcher'];
    server.use(
      http.get(simccV2Url('/researcher'), ({ request }) => {
        requests.push(new URL(request.url).searchParams);
        return HttpResponse.json({
          ...fixture,
          pagination: {
            ...fixture.pagination,
            page: Number(new URL(request.url).searchParams.get('page') ?? '1'),
            total_pages: 2,
            total_items: 20,
            has_next: true,
          },
          data: fixture.data.map((researcher) => ({
            ...researcher,
            qualis_counts: {
              by_qualis: { A1: 2 },
              total: 2,
              citations: 10,
            },
          })),
        });
      }),
    );

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <QualisResearcherTable
          scope={{ graduate_program_id: ['prog-1'] }}
          yearStart={2017}
          yearEnd={2020}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(requests[0]?.get('year_start')).toBe('2017');
      expect(requests[0]?.get('year_end')).toBe('2020');
      expect(requests[0]?.get('page')).toBe('1');
    });

    await userEvent.click(
      await screen.findByRole('button', { name: /próxima/i }),
    );
    await waitFor(() => {
      expect(requests.at(-1)?.get('page')).toBe('2');
    });

    rerender(
      <QueryClientProvider client={client}>
        <QualisResearcherTable
          scope={{ graduate_program_id: ['prog-1'] }}
          yearStart={2021}
          yearEnd={2024}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      const last = requests.at(-1)!;
      expect(last.get('year_start')).toBe('2021');
      expect(last.get('year_end')).toBe('2024');
      expect(last.get('page')).toBe('1');
    });
  });
});
