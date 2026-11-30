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
});
