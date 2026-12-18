import { useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import type {
  DatasetCatalog,
  DatasetCatalogFilter,
  DatasetCollection,
  DatasetListFilter,
} from '@/entities/dataset/model';
import { DATASET_LIST_FILTERS } from '@/entities/dataset/model';
import {
  formatList,
  parseList,
  searchCollections,
  type DatasetSearch,
} from '@/entities/dataset/search';
import {
  graduateProgramDetailQueryOptions,
  graduateProgramListQueryOptions,
} from '@/entities/graduate-program/queries';
import { institutionListQueryOptions } from '@/entities/institution/queries';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import type { SearchPatch } from './builder-state';
import { OptionPicker } from './option-picker';

const COLLECTION_FALLBACK: Record<DatasetCollection, string> = {
  simcc: 'Pesquisadores das instituições parceiras.',
  fomento: 'Bolsistas fornecidos pela Fapesb.',
};

const isListFilter = (key: string): key is DatasetListFilter =>
  DATASET_LIST_FILTERS.some((value) => value === key);

function CollectionFilter({
  catalog,
  search,
  onChange,
}: {
  catalog: DatasetCatalog;
  search: DatasetSearch;
  onChange: (patch: SearchPatch) => void;
}) {
  const selected = searchCollections(search);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">Coleção</legend>
      <p className="text-xs text-muted-foreground">
        Obrigatória: define de onde vêm os pesquisadores.
      </p>
      {catalog.collections.map((option) => {
        const value = option.value as DatasetCollection;
        const checked = selected.includes(value);
        const id = `dataset-collection-${value}`;
        return (
          <label
            key={value}
            htmlFor={id}
            className="flex cursor-pointer items-start gap-2 text-sm"
          >
            <Checkbox
              id={id}
              checked={checked}
              disabled={checked && selected.length === 1}
              onCheckedChange={() =>
                onChange({
                  collection: formatList(
                    checked
                      ? selected.filter((item) => item !== value)
                      : [...selected, value],
                  ),
                })
              }
              className="mt-0.5"
            />
            <span className="flex flex-col">
              <span>
                <code className="text-xs">{value}</code> · {option.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {option.description ?? COLLECTION_FALLBACK[value]}
              </span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

function InstitutionFilter({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const { data, isPending, isError } = useQuery(
    institutionListQueryOptions({ per_page: 100 }),
  );
  const needle = query.trim().toLowerCase();
  const all = (data?.data ?? []).map((item) => ({
    value: item.id,
    label: item.acronym ? `${item.acronym} · ${item.name}` : item.name,
  }));
  return (
    <OptionPicker
      label="Instituições"
      description="Instituição de vínculo do pesquisador."
      options={all.filter(
        (option) =>
          !needle ||
          option.label.toLowerCase().includes(needle) ||
          selected.includes(option.value),
      )}
      selected={selected}
      onChange={onChange}
      query={query}
      onQueryChange={setQuery}
      loading={isPending}
      failed={isError}
    />
  );
}

function ProgramFilter({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 300);
  const { data, isPending, isError } = useQuery(
    graduateProgramListQueryOptions({
      q: debounced || undefined,
      per_page: 30,
      sort_by: 'name',
    }),
  );
  const labels = useQueries({
    queries: selected.map((id) => graduateProgramDetailQueryOptions(id)),
    combine: (results) =>
      Object.fromEntries(
        results.flatMap((result, index) => {
          const program = result.data?.data;
          const id = selected[index];
          return program && id ? [[id, program.acronym ?? program.name]] : [];
        }),
      ),
  });
  return (
    <OptionPicker
      label="Programas de pós-graduação"
      description="Corpo docente oficial da Capes."
      options={(data?.data ?? []).map((item) => ({
        value: item.id,
        label: item.acronym ? `${item.acronym} · ${item.name}` : item.name,
      }))}
      selected={selected}
      selectedLabels={labels}
      onChange={onChange}
      query={query}
      onQueryChange={setQuery}
      loading={isPending}
      failed={isError}
    />
  );
}

/** Campo de texto para códigos e nomes, separados por vírgula. */
function TextFilter({
  filter,
  values,
  onChange,
}: {
  filter: DatasetCatalogFilter;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const id = `dataset-filter-${filter.key}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {filter.label}
      </label>
      <p className="text-xs text-muted-foreground">
        {filter.description} Separe os valores por vírgula.
      </p>
      <Input
        id={id}
        key={values.join('~')}
        defaultValue={values.join(', ')}
        onBlur={(event) =>
          onChange(
            event.target.value
              .split(',')
              .map((value) => value.trim())
              .filter(Boolean),
          )
        }
        className="h-9"
      />
    </div>
  );
}

/** Passo 3: coleção e filtros do catálogo que valem para o grão. */
export function FiltersPanel({
  catalog,
  search,
  onChange,
}: {
  catalog: DatasetCatalog;
  search: DatasetSearch;
  onChange: (patch: SearchPatch) => void;
}) {
  const articles = search.grain === 'production' && search.kind === 'article';

  return (
    <div className="flex flex-col gap-5">
      <CollectionFilter catalog={catalog} search={search} onChange={onChange} />
      {catalog.filters.map((filter) => {
        if (!isListFilter(filter.key)) return null;
        if (filter.key === 'qualis' && !articles) return null;
        const values = parseList(search[filter.key]);
        const set = (next: string[]) =>
          onChange({ [filter.key]: formatList(next) });

        if (filter.key === 'institution_id') {
          return (
            <InstitutionFilter
              key={filter.key}
              selected={values}
              onChange={set}
            />
          );
        }
        if (filter.key === 'graduate_program_id') {
          return (
            <ProgramFilter key={filter.key} selected={values} onChange={set} />
          );
        }
        if ((filter.options ?? []).length > 0) {
          return (
            <OptionPicker
              key={filter.key}
              label={filter.label}
              description={filter.description}
              options={(filter.options ?? []).map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              selected={values}
              onChange={set}
            />
          );
        }
        return (
          <TextFilter
            key={filter.key}
            filter={filter}
            values={values}
            onChange={set}
          />
        );
      })}
    </div>
  );
}
