import { queryOptions } from '@tanstack/react-query';
import { simcc, unwrap } from '@/api/simcc';

export const freshnessKeys = {
  all: ['freshness'] as const,
};

export function freshnessQueryOptions() {
  return queryOptions({
    queryKey: freshnessKeys.all,
    queryFn: ({ signal }) => unwrap(simcc.GET('/freshness', { signal })),
    staleTime: 5 * 60 * 1000,
  });
}
