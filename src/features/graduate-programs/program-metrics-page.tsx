import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  Building2,
  CalendarRange,
  ChartColumnBig,
  GraduationCap,
  Info,
} from 'lucide-react';
import {
  cleanProgramText,
  formatCapesRating,
  formatCount,
} from '@/entities/graduate-program/model';
import { graduateProgramDetailQueryOptions } from '@/entities/graduate-program/queries';
import { InstitutionRef } from '@/entities/institution/ui/institution-ref';
import { ScopeAnalyticsGrid } from '@/entities/production/ui/scope-analytics-grid';
import { formatAnalyticsPeriodLabel } from '@/shared/lib/capes-quadrennials';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { LoadingBlock } from '@/shared/ui/loading-block';
import {
  buildProgramMetricsPeriodPatch,
  DEFAULT_PROGRAM_METRICS_QUADRENNIAL,
  resolveProgramMetricsPeriod,
  type ProgramMetricsSearch,
} from './search';

export interface ProgramMetricsPageProps {
  programId: string;
  search: ProgramMetricsSearch;
}

function MetricsNotice({
  icon: Icon,
  children,
}: {
  icon: typeof Info;
  children: ReactNode;
}) {
  return (
    <div
      role="note"
      className="flex items-start gap-2.5 rounded-lg border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground"
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-eng-blue" aria-hidden />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}

/** Página dedicada às métricas e gráficos agregados de um programa de pós-graduação. */
export function ProgramMetricsPage({
  programId,
  search,
}: ProgramMetricsPageProps) {
  const navigate = useNavigate();
  const { data, isPending, isError, refetch } = useQuery(
    graduateProgramDetailQueryOptions(programId),
  );
  const program = data?.data;

  if (isPending) {
    return <LoadingBlock />;
  }

  if (isError || !program) {
    return (
      <Card className="flex flex-col items-start gap-3 p-6">
        <p className="text-sm font-medium text-foreground">
          Não foi possível carregar os dados deste programa.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/pos-graduacao/$id" params={{ id: programId }}>
              Voltar ao programa
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  const acronym = cleanProgramText(program.acronym);
  const ratingLabel = formatCapesRating(program.rating);
  const headquarters = program.headquarters ?? null;

  const totalResearchers = program.counts?.researchers ?? 0;
  const linkedResearchers =
    program.counts?.researchers_linked ?? totalResearchers;
  const unlinkedResearchers = Math.max(0, totalResearchers - linkedResearchers);
  const coverageNote =
    unlinkedResearchers > 0
      ? `As produções e indicadores deste programa consideram exclusivamente os ${formatCount(linkedResearchers)} docentes com currículo Lattes indexado no SIMCC (de ${formatCount(totalResearchers)} registrados na CAPES).`
      : null;

  const period = resolveProgramMetricsPeriod(search);
  const periodLabel = formatAnalyticsPeriodLabel(
    period.yearStart,
    period.yearEnd,
  );

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-lg border bg-card text-eng-blue"
            >
              <ChartColumnBig className="size-6" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {acronym && (
                  <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                    {acronym}
                  </span>
                )}
                {ratingLabel && (
                  <Badge variant="outline" size="sm">
                    <GraduationCap className="size-3" aria-hidden />
                    {ratingLabel}
                  </Badge>
                )}
              </div>
              <h1 className="text-xl leading-tight font-semibold tracking-tight text-foreground md:text-2xl">
                Métricas de {program.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                Temas, periódicos, áreas, bolsas e artigos por estrato Qualis
              </p>
              {(headquarters || program.institution) && (
                <div className="pt-1">
                  {headquarters?.id ? (
                    <InstitutionRef
                      institution={{
                        id: headquarters.id,
                        name: headquarters.name,
                        acronym: headquarters.acronym,
                      }}
                      showIcon
                    />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Building2
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                      <span>
                        {headquarters?.name ?? program.institution?.name}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {coverageNote && (
        <MetricsNotice icon={Info}>{coverageNote}</MetricsNotice>
      )}

      <ScopeAnalyticsGrid
        scope={{ graduate_program_id: [programId] }}
        yearStart={period.yearStart}
        yearEnd={period.yearEnd}
        periodNotice={
          <MetricsNotice icon={CalendarRange}>
            {period.isDefaultQuadrennial ? (
              <>
                <strong>Recorte temporal:</strong> por padrão, os gráficos
                exibem a última avaliação quadrienal da CAPES (
                {DEFAULT_PROGRAM_METRICS_QUADRENNIAL.label}). Você pode alternar
                para outras quadrienais, definir um intervalo personalizado ou
                visualizar todo o histórico no filtro acima.
              </>
            ) : period.isFilteredSlice ? (
              <>
                <strong>Recorte temporal:</strong> os gráficos exibem apenas os
                dados do período selecionado ({periodLabel}). Para visualizar
                todo o histórico disponível, selecione &ldquo;Todo o
                período&rdquo; no filtro acima.
              </>
            ) : (
              <>
                <strong>Histórico completo:</strong> exibindo todos os anos
                disponíveis. Use os botões de quadrienal CAPES ou os campos de
                ano acima para analisar um recorte específico.
              </>
            )}
          </MetricsNotice>
        }
        onYearChange={(next) => {
          void navigate({
            to: '/pos-graduacao/$id/metricas',
            params: { id: programId },
            search: buildProgramMetricsPeriodPatch(next),
            replace: true,
            resetScroll: false,
          });
        }}
      />
    </div>
  );
}
