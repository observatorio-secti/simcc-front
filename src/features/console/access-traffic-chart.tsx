import { TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyTrafficPoint } from '@/entities/analytics/model';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';

const AXIS_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' };
const GRID_STROKE = 'var(--border)';
const PAGE_VIEWS_COLOR = 'var(--color-eng-blue)';
const SESSIONS_COLOR = 'var(--color-chart-neutral-5)';

const numberFormat = new Intl.NumberFormat('pt-BR');
const compactFormat = new Intl.NumberFormat('pt-BR', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

interface TooltipPayloadEntry {
  name?: string | number;
  value?: unknown;
  color?: string;
  dataKey?: string | number;
}

function TrafficTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: unknown;
  payload?: readonly TooltipPayloadEntry[];
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="flex min-w-36 flex-col gap-1 rounded-md border bg-card px-3 py-2 text-xs">
      {label != null && (
        <span className="font-semibold text-foreground">
          Dia {String(label)}
        </span>
      )}
      {payload.map((entry, index) => (
        <span
          key={String(entry.dataKey ?? index)}
          className="flex items-center gap-2"
        >
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-[2px]"
            style={{ background: entry.color }}
          />
          <span className="text-muted-foreground">
            {String(entry.name ?? entry.dataKey ?? '')}
          </span>
          <span className="ml-auto pl-3 font-medium text-foreground tabular-nums">
            {numberFormat.format(Number(entry.value ?? 0))}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Gráfico de linha diária: visualizações vs. sessões no período. */
export function AccessTrafficChart({
  data,
}: {
  data: readonly DailyTrafficPoint[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Evolução diária de tráfego</CardTitle>
        <CardDescription>
          Comparativo diário entre visualizações de páginas e sessões de
          usuários.
        </CardDescription>
        <CardAction>
          <ul className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <li className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ background: PAGE_VIEWS_COLOR }}
              />
              Visualizações
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ background: SESSIONS_COLOR }}
              />
              Sessões
            </li>
          </ul>
        </CardAction>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="Sem dados diários no período"
            description="Quando houver eventos registrados no GA4, a evolução aparece aqui."
            className="py-8"
          />
        ) : (
          <div
            role="img"
            aria-label="Evolução diária de tráfego"
            className="h-[260px] w-full min-w-0"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={[...data]}
                margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
              >
                <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={AXIS_TICK}
                  axisLine={{ stroke: GRID_STROKE }}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tickFormatter={(value: number) =>
                    Math.abs(value) >= 1000
                      ? compactFormat.format(value)
                      : numberFormat.format(value)
                  }
                />
                <Tooltip
                  content={<TrafficTooltip />}
                  cursor={{ stroke: GRID_STROKE }}
                />
                <Line
                  type="monotone"
                  dataKey="pageViews"
                  name="Visualizações"
                  stroke={PAGE_VIEWS_COLOR}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="sessions"
                  name="Sessões"
                  stroke={SESSIONS_COLOR}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
