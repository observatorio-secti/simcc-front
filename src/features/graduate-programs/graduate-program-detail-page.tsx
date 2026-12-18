import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GraduationCap,
  Hash,
  Info,
  Mail,
  MapPin,
  Phone,
  Search,
  TextSearch,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  cleanProgramText,
  formatCapesRating,
  formatCount,
  formatFacultyCategory,
  formatProgramArea,
  formatProgramLocation,
  formatProgramModality,
  formatProgramType,
  resolveProgramAreaColor,
  type GraduateProgramResearcherItem,
  type ProgramInstitution,
} from '@/entities/graduate-program/model';
import {
  graduateProgramDetailQueryOptions,
  graduateProgramResearchersQueryOptions,
} from '@/entities/graduate-program/queries';
import { ResearchLines } from '@/entities/graduate-program/ui/research-lines';
import { InstitutionRef } from '@/entities/institution/ui/institution-ref';
import type { ProductionKind } from '@/entities/production/model';
import { ProductionsTab } from '@/entities/production/ui/productions-tab';
import {
  PRODUCTION_TAB_ITEMS,
  PRODUCTION_TAB_KINDS,
} from '@/entities/production/ui/productions-tab-config';
import type { ResearcherSummary } from '@/entities/researcher/model';
import { PersonCard } from '@/entities/researcher/ui/person-card';
import { PersonGrid } from '@/entities/researcher/ui/person-grid';
import { cn } from '@/shared/lib/cn';
import { FALLBACK_COLOR } from '@/shared/lib/design-tokens';
import { Badge, Dot, Tag } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { focusRing } from '@/shared/ui/focus-ring';
import { Input } from '@/shared/ui/input';
import { LoadingBlock } from '@/shared/ui/loading-block';
import { Pagination } from '@/shared/ui/pagination';
import { PowerBiEmbed } from '@/shared/ui/power-bi-embed';
import { StatCard } from '@/shared/ui/stat-card';
import { Switch } from '@/shared/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { DISCENTES_PANEL } from './program-panels';
import {
  buildProgramAnalyticsYearPatch,
  graduateProgramDetailSearch,
  resolveProgramAnalyticsYears,
  type GraduateProgramDetailSearch,
  type GraduateProgramDetailTab,
} from './search';
import { ProgramAnalytics } from './program-analytics';

const DEFAULT_DETAIL_SEARCH: GraduateProgramDetailSearch =
  graduateProgramDetailSearch.schema.parse({});

function isGraduateProgramDetailTab(
  value: string,
): value is GraduateProgramDetailTab {
  return (
    value === 'researchers' ||
    value === 'students' ||
    value in PRODUCTION_TAB_KINDS
  );
}

export interface GraduateProgramDetailPageProps {
  programId: string;
  search?: GraduateProgramDetailSearch;
  onOpenProduction?: (kind: ProductionKind, id: string) => void;
}

function CoverageNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex items-start gap-2.5 rounded-lg border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-eng-blue" aria-hidden />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}

function UnlinkedFacultyCard({
  item,
}: {
  item: Pick<
    GraduateProgramResearcherItem,
    'name' | 'category' | 'ies_acronym' | 'lattes_id'
  >;
}) {
  const categoryLabel = formatFacultyCategory(item.category);
  const iesLabel = cleanProgramText(item.ies_acronym);
  const lattesId = cleanProgramText(item.lattes_id);

  return (
    <Card className="relative flex aspect-[3/4] flex-col justify-between overflow-hidden border-dashed bg-muted/25 p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {categoryLabel && <Tag variant="neutral">{categoryLabel}</Tag>}
        <Badge
          variant="outline"
          size="sm"
          className="max-w-full truncate text-muted-foreground"
        >
          Não indexado no SIMCC
        </Badge>
      </div>

      <div
        aria-hidden
        className="my-auto grid place-items-center py-2 text-muted-foreground/30"
      >
        <User className="size-12" strokeWidth={1.5} />
      </div>

      <div className="mt-auto flex min-w-0 flex-col gap-1">
        <Link
          to="/busca"
          search={{ q: item.name, type: 'name' }}
          title={item.name}
          className={cn(
            'line-clamp-3 rounded-sm text-sm leading-snug font-semibold text-foreground underline-offset-4 transition-colors hover:text-eng-blue hover:underline',
            focusRing,
          )}
        >
          {item.name}
        </Link>

        {iesLabel && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Building2 className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{iesLabel}</span>
          </p>
        )}

        {lattesId && (
          <a
            href={`https://lattes.cnpq.br/${encodeURIComponent(lattesId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-eng-blue hover:underline"
          >
            <span>Lattes</span>
            <ExternalLink className="size-3" aria-hidden />
          </a>
        )}
      </div>
    </Card>
  );
}

function ProgramInstitutionRow({
  institution,
  isHeadquarters,
}: {
  institution: ProgramInstitution;
  isHeadquarters: boolean;
}) {
  const siteUrl = normalizeSiteUrl(institution.site);
  const email = cleanProgramText(institution.email);
  const phone = cleanProgramText(institution.phone);

  return (
    <div className="flex flex-col gap-1.5 rounded-md border bg-card p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {institution.id ? (
          <Link
            to="/instituicoes/$id"
            params={{ id: institution.id }}
            search={{} as never}
            className={cn(
              'text-sm font-medium text-foreground underline-offset-4 hover:text-eng-blue hover:underline',
              focusRing,
            )}
          >
            {institution.name}
          </Link>
        ) : (
          <span className="text-sm font-medium text-foreground">
            {institution.name}
          </span>
        )}
        {institution.acronym && (
          <Tag variant="neutral">{institution.acronym}</Tag>
        )}
        {isHeadquarters && <Tag variant="brand">Sede</Tag>}
        {!institution.is_partner && (
          <Badge variant="outline" className="text-muted-foreground">
            Externa
          </Badge>
        )}
      </div>

      {(phone || email || siteUrl) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {phone && (
            <span className="inline-flex items-center gap-1">
              <Phone className="size-3 shrink-0" aria-hidden />
              <span>{phone}</span>
            </span>
          )}
          {email && (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1 hover:text-eng-blue hover:underline"
            >
              <Mail className="size-3 shrink-0" aria-hidden />
              <span className="break-all">{email}</span>
            </a>
          )}
          {siteUrl && (
            <a
              href={siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-eng-blue hover:underline"
            >
              <span>Site</span>
              <ExternalLink className="size-3 shrink-0" aria-hidden />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function GraduateProgramResearchersTab({
  programId,
  search,
  onPageChange,
  onPerPageChange,
  onClearQuery,
}: {
  programId: string;
  search: GraduateProgramDetailSearch;
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
  onClearQuery: () => void;
}) {
  const { data, isPending, isFetching } = useQuery(
    graduateProgramResearchersQueryOptions(programId, {
      only_linked: search.only_linked === true ? true : undefined,
      q: search.q,
      page: search.page,
      per_page: search.per_page,
    }),
  );

  if (isPending) {
    return <LoadingBlock />;
  }

  const members = data?.data ?? [];
  const counts = data?.counts;
  const onlyLinked = search.only_linked === true;

  if (members.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Nenhum docente encontrado"
        description={
          search.q
            ? `Não encontramos docentes para "${search.q}" neste programa.`
            : onlyLinked
              ? 'Nenhum docente deste programa possui currículo indexado no SIMCC.'
              : 'Este programa ainda não possui docentes listados.'
        }
        action={
          search.q ? (
            <Button type="button" variant="outline" onClick={onClearQuery}>
              Limpar filtro
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div aria-busy={isFetching || undefined} className="flex flex-col gap-4">
      {counts && counts.unlinked > 0 && (
        <CoverageNotice>
          {onlyLinked ? (
            <>
              Exibindo apenas os{' '}
              <strong>{formatCount(counts.linked)} docentes</strong> com
              currículo Lattes indexado no SIMCC (de um total de{' '}
              <strong>{formatCount(counts.total)}</strong> registrados na
              CAPES). Desligue o switch acima para visualizar também os{' '}
              {formatCount(counts.unlinked)} docentes sem perfil na plataforma.
            </>
          ) : (
            <>
              Listando todos os{' '}
              <strong>{formatCount(counts.total)} docentes</strong> registrados
              na CAPES: <strong>{formatCount(counts.linked)}</strong> possuem
              currículo indexado no SIMCC e{' '}
              <strong>{formatCount(counts.unlinked)}</strong> ainda não estão na
              plataforma (suas produções não entram nas abas de produção
              abaixo).
            </>
          )}
        </CoverageNotice>
      )}

      <PersonGrid>
        {members.map((member, index) =>
          member.is_linked && member.researcher ? (
            <PersonCard
              key={member.researcher.id}
              researcher={member.researcher as ResearcherSummary}
            />
          ) : (
            <UnlinkedFacultyCard
              key={`${member.name}-${index}`}
              item={member}
            />
          ),
        )}
      </PersonGrid>

      {data?.pagination && (
        <Pagination
          pagination={data.pagination}
          onPageChange={onPageChange}
          onPerPageChange={onPerPageChange}
        />
      )}
    </div>
  );
}

/**
 * Cartão "Informações gerais". No desktop fica preso à altura do cabeçalho do
 * programa (posicionado sobre a coluna lateral); se o conteúdo não couber,
 * "Ver mais" o expande por cima da página, sem empurrar o layout.
 */
function GeneralInfoCard({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const element = contentRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      setOverflowing(element.scrollHeight > element.clientHeight + 1);
    });
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);

  const showToggle = overflowing || expanded;

  return (
    <Card
      className={cn(
        'flex flex-col lg:absolute lg:inset-x-0 lg:top-0',
        expanded ? 'lg:z-20 lg:shadow-lg' : 'lg:bottom-0',
      )}
    >
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Informações gerais
        </CardTitle>
      </CardHeader>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <CardContent
          ref={contentRef}
          id="program-general-info"
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden text-sm"
        >
          {children}
        </CardContent>
        {overflowing && !expanded && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-card to-transparent"
          />
        )}
      </div>
      {showToggle && (
        <div className="px-6 pb-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            aria-expanded={expanded}
            aria-controls="program-general-info"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Ver menos' : 'Ver mais'}
            {expanded ? (
              <ChevronUp className="size-4" aria-hidden />
            ) : (
              <ChevronDown className="size-4" aria-hidden />
            )}
          </Button>
        </div>
      )}
    </Card>
  );
}

function normalizeSiteUrl(raw: string | null | undefined): string | null {
  const cleaned = cleanProgramText(raw);
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

/**
 * Página de detalhe de programa de pós-graduação (Template E: Perfil).
 * Exibe cabeçalho com badges, descrição, KPIs, linhas de pesquisa e coluna
 * lateral de informações gerais.
 */
export function GraduateProgramDetailPage({
  programId,
  search = DEFAULT_DETAIL_SEARCH,
  onOpenProduction,
}: GraduateProgramDetailPageProps) {
  const navigate = useNavigate({ from: '/pos-graduacao/$id' });
  const detailQuery = useQuery(graduateProgramDetailQueryOptions(programId));

  const [queryInput, setQueryInput] = useState(search.q ?? '');
  const [prevSearchQ, setPrevSearchQ] = useState(search.q);

  if (prevSearchQ !== search.q) {
    setPrevSearchQ(search.q);
    setQueryInput(search.q ?? '');
  }

  const activeTab: GraduateProgramDetailTab = search.tab ?? 'researchers';

  function updateSearch(
    patch: Partial<GraduateProgramDetailSearch>,
    options?: { resetPage?: boolean },
  ) {
    const next = graduateProgramDetailSearch.update(search, patch, options);
    void navigate({
      search: () => next,
    });
  }

  function handleTabChange(nextValue: string) {
    if (!isGraduateProgramDetailTab(nextValue)) return;
    const isProductionTab =
      nextValue !== 'researchers' && nextValue !== 'students';
    updateSearch({
      tab: nextValue === 'researchers' ? undefined : nextValue,
      q: undefined,
      ...(!isProductionTab
        ? {
            year_start: undefined,
            year_end: undefined,
            sort_by: undefined,
            sort_order: undefined,
            view: undefined,
          }
        : {}),
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = queryInput.trim();
    updateSearch({ q: trimmed || undefined });
  }

  function handleClearQuery() {
    setQueryInput('');
    if (search.q) {
      updateSearch({ q: undefined });
    }
  }

  if (detailQuery.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <LoadingBlock />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data?.data) {
    return (
      <div className="flex flex-col gap-6">
        <Card className="p-6">
          <EmptyState
            icon={GraduationCap}
            title="Programa não encontrado"
            description="Não foi possível carregar os dados deste programa de pós-graduação."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="outline">
                  <Link to="/pos-graduacao">Voltar ao catálogo</Link>
                </Button>
                <Button
                  type="button"
                  onClick={() => void detailQuery.refetch()}
                >
                  Tentar novamente
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  const program = detailQuery.data.data;
  const acronym = cleanProgramText(program.acronym);
  const nameEn = cleanProgramText(program.name_en);
  const code = cleanProgramText(program.code);
  const capesLabel = formatCapesRating(program.rating);
  const modalityLabel = formatProgramModality(program.modality);
  const typeLabel = formatProgramType(program.type);
  const areaLabel = formatProgramArea(program.area);
  const areaColor = areaLabel ? resolveProgramAreaColor(program.area) : null;
  const useOutlineArea =
    areaColor !== null &&
    (Boolean(areaColor.light) || areaColor.bg === FALLBACK_COLOR.bg);
  const location = formatProgramLocation(program.city, program.state);
  const description = cleanProgramText(program.description);
  const siteUrl = normalizeSiteUrl(program.site);
  const coordinator = cleanProgramText(program.coordinator);
  const email = cleanProgramText(program.email);
  const phone = cleanProgramText(program.phone);
  const start = cleanProgramText(program.start);
  const researchLines = program.research_lines ?? [];
  const headquarters = program.headquarters ?? null;
  const partnerInstitutions = program.partner_institutions ?? [];
  const totalResearchers = program.counts?.researchers ?? 0;
  const linkedResearchers =
    program.counts?.researchers_linked ?? totalResearchers;
  const unlinkedResearchers = Math.max(0, totalResearchers - linkedResearchers);
  const onlyLinked = search.only_linked === true;
  const productionCoverageNote =
    unlinkedResearchers > 0
      ? `As produções e indicadores deste programa consideram exclusivamente os ${formatCount(linkedResearchers)} docentes com currículo Lattes indexado no SIMCC (de ${formatCount(totalResearchers)} registrados na CAPES).`
      : null;
  const analyticsYears = resolveProgramAnalyticsYears(search);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0 p-6">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-3">
                {code && (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Hash className="size-3.5" aria-hidden />
                    Código CAPES: {code}
                  </span>
                )}
                {start && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden />
                    Início: {start}
                  </span>
                )}
              </div>
              {siteUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={siteUrl} target="_blank" rel="noopener noreferrer">
                    Site do programa
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </Button>
              )}
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div
                aria-hidden
                className="grid size-16 shrink-0 place-items-center rounded-lg border bg-card text-eng-blue"
              >
                <GraduationCap className="size-8" />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                {acronym && (
                  <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                    {acronym}
                  </span>
                )}
                <h1 className="text-2xl leading-tight font-semibold tracking-tight text-foreground md:text-3xl">
                  {program.name}
                </h1>
                {nameEn && (
                  <p className="text-sm text-muted-foreground italic">
                    {nameEn}
                  </p>
                )}

                {(headquarters || program.institution) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {headquarters ? (
                      headquarters.id ? (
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
                          <span>{headquarters.name}</span>
                        </span>
                      )
                    ) : (
                      program.institution && (
                        <InstitutionRef
                          institution={program.institution}
                          showIcon
                        />
                      )
                    )}
                    {partnerInstitutions.length > 0 && (
                      <Tag variant="brand">Sede</Tag>
                    )}
                    {program.is_associative && (
                      <Badge variant="outline">
                        Programa em rede ({partnerInstitutions.length + 1}{' '}
                        instituições)
                      </Badge>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {capesLabel && <Tag variant="brand">{capesLabel}</Tag>}
                  {modalityLabel && (
                    <Badge variant="outline">{modalityLabel}</Badge>
                  )}
                  {typeLabel && <Badge variant="outline">{typeLabel}</Badge>}
                  {areaLabel &&
                    areaColor &&
                    (useOutlineArea ? (
                      <Badge
                        variant="outline"
                        className="text-foreground uppercase"
                      >
                        <Dot className={areaColor.bg} />
                        <span>{areaLabel}</span>
                      </Badge>
                    ) : (
                      <Badge className={cn(areaColor.bg, 'uppercase')}>
                        {areaLabel}
                      </Badge>
                    ))}
                  {location && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" aria-hidden />
                      <span>{location}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {description && (
              <p className="border-t pt-4 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </Card>

        <aside className="relative min-w-0">
          <GeneralInfoCard>
            <div className="flex items-start gap-2.5">
              <User
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Coordenação</p>
                <p className="font-medium text-foreground">
                  {coordinator ?? 'Não informado'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">E-mail</p>
                {email ? (
                  <a
                    href={`mailto:${email}`}
                    className="font-medium break-all text-foreground underline-offset-4 hover:text-eng-blue hover:underline"
                  >
                    {email}
                  </a>
                ) : (
                  <p className="font-medium text-foreground">Não informado</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Telefone</p>
                <p className="font-medium text-foreground">
                  {phone ?? 'Não informado'}
                </p>
              </div>
            </div>

            {(headquarters || program.institution) && (
              <div className="flex items-start gap-2.5">
                <Building2
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    Instituição sede
                  </p>
                  <p className="font-medium text-foreground">
                    {headquarters?.name ?? program.institution?.name}
                  </p>
                </div>
              </div>
            )}

            {location && (
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Localização</p>
                  <p className="font-medium text-foreground">{location}</p>
                </div>
              </div>
            )}
          </GeneralInfoCard>
        </aside>
      </div>

      {(headquarters || partnerInstitutions.length > 0) &&
        partnerInstitutions.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Instituições associadas (
                {partnerInstitutions.length + (headquarters ? 1 : 0)})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {headquarters && (
                <ProgramInstitutionRow
                  institution={headquarters}
                  isHeadquarters
                />
              )}
              {partnerInstitutions.map((inst) => (
                <ProgramInstitutionRow
                  key={`${inst.ies_code ?? inst.name}`}
                  institution={inst}
                  isHeadquarters={false}
                />
              ))}
            </CardContent>
          </Card>
        )}

      <div className="flex min-w-0 flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            title={
              onlyLinked
                ? 'Docentes indexados no SIMCC'
                : 'Docentes no programa'
            }
            value={onlyLinked ? linkedResearchers : totalResearchers}
            caption={
              unlinkedResearchers > 0
                ? onlyLinked
                  ? `${formatCount(linkedResearchers)} com perfil no SIMCC de ${formatCount(totalResearchers)} na CAPES (base das produções)`
                  : `${formatCount(totalResearchers)} na CAPES · ${formatCount(linkedResearchers)} no SIMCC e ${formatCount(unlinkedResearchers)} fora da plataforma`
                : 'pesquisadores com perfil indexado no programa'
            }
            icon={Users}
          >
            {unlinkedResearchers > 0 && (
              <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3">
                <label
                  htmlFor="program-only-linked-switch"
                  className="cursor-pointer text-xs font-medium text-foreground"
                >
                  Apenas indexados no SIMCC
                </label>
                <Switch
                  id="program-only-linked-switch"
                  checked={onlyLinked}
                  onCheckedChange={(checked) =>
                    updateSearch({
                      only_linked: checked ? true : undefined,
                    })
                  }
                />
              </div>
            )}
          </StatCard>
          <StatCard
            title="Linhas de pesquisa"
            value={researchLines.length}
            caption="cadastradas no programa"
            icon={TextSearch}
          />
        </div>

        <ResearchLines lines={researchLines} />

        <ProgramAnalytics
          programId={programId}
          open={search.analises === true}
          coverageNote={productionCoverageNote}
          onOpenChange={(open) =>
            updateSearch(
              open
                ? { analises: true }
                : {
                    analises: undefined,
                    analises_year_start: undefined,
                    analises_year_end: undefined,
                    analises_periodo: undefined,
                  },
              { resetPage: false },
            )
          }
          yearStart={analyticsYears.yearStart}
          yearEnd={analyticsYears.yearEnd}
          onYearChange={(next) =>
            updateSearch(buildProgramAnalyticsYearPatch(next), {
              resetPage: false,
            })
          }
        />

        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="flex flex-col gap-4"
        >
          <TabsList variant="pills">
            <TabsTrigger value="researchers">
              <Users aria-hidden />
              <span>Pesquisadores</span>
            </TabsTrigger>
            {PRODUCTION_TAB_ITEMS.map(({ key, label, icon: Icon }) => (
              <TabsTrigger key={key} value={key}>
                <Icon aria-hidden />
                <span>{label}</span>
              </TabsTrigger>
            ))}
            <TabsTrigger value="students">
              <UserCheck aria-hidden />
              <span>{DISCENTES_PANEL.title}</span>
            </TabsTrigger>
          </TabsList>

          {activeTab !== 'students' && (
            <form
              role="search"
              aria-label={
                activeTab === 'researchers'
                  ? 'Filtrar pesquisadores do programa'
                  : 'Filtrar produções do programa'
              }
              onSubmit={handleSearchSubmit}
              className="flex h-[52px] items-center gap-3 rounded-lg border bg-card px-4"
            >
              <Search
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={queryInput}
                onChange={(event) => setQueryInput(event.target.value)}
                placeholder={
                  activeTab === 'researchers'
                    ? 'Filtrar pesquisadores por nome ou termo'
                    : 'Filtrar produções por título ou termo'
                }
                aria-label={
                  activeTab === 'researchers'
                    ? 'Filtrar pesquisadores por nome ou termo'
                    : 'Filtrar produções por título ou termo'
                }
                className="h-auto flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
              />
              {queryInput && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleClearQuery}
                  aria-label="Limpar filtro"
                >
                  <X className="size-4" aria-hidden />
                </Button>
              )}
              <Button type="submit" size="sm">
                Filtrar
              </Button>
            </form>
          )}

          <TabsContent value="researchers" className="mt-0">
            <GraduateProgramResearchersTab
              programId={programId}
              search={search}
              onPageChange={(page) =>
                updateSearch({ page }, { resetPage: false })
              }
              onPerPageChange={(per_page) => updateSearch({ per_page })}
              onClearQuery={handleClearQuery}
            />
          </TabsContent>

          {PRODUCTION_TAB_ITEMS.map(({ key, label, kinds }) => (
            <TabsContent
              key={key}
              value={key}
              className="mt-0 flex flex-col gap-4"
            >
              {productionCoverageNote && (
                <CoverageNotice>{productionCoverageNote}</CoverageNotice>
              )}
              <ProductionsTab
                scopeFilter={{ graduate_program_id: [programId] }}
                emptyContext={{
                  inScope: 'neste programa',
                  owner: 'Este programa',
                }}
                kinds={kinds}
                search={search}
                onUpdateSearch={updateSearch}
                onOpenProduction={onOpenProduction}
                onClearQuery={handleClearQuery}
                chartTitle={`${label} por ano`}
              />
            </TabsContent>
          ))}

          <TabsContent value="students" className="mt-0">
            <PowerBiEmbed
              src={DISCENTES_PANEL.src}
              title={DISCENTES_PANEL.title}
              description={DISCENTES_PANEL.description}
              previewSrc={DISCENTES_PANEL.previewSrc}
              unavailable={DISCENTES_PANEL.unavailable}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
