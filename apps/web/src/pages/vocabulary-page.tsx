import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { authApi } from '../lib/auth';
import { vocabularyApi, type VocabularyItem } from '../lib/api';
import { useGuestMode } from '../features/guest/guest-mode';
import { demoVocabulary } from '../features/guest/demo-data';
import { VocabularyFormDialog } from '../components/vocabulary/vocabulary-form-dialog';
import { PageHeader } from '../components/page-header';
import { StatusBadge } from '../components/status-badge';
import { DemoBadge } from '../components/demo-badge';
import { SignedOutNotice, GuestRegisterCta } from '../components/layout/auth-notices';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const STATUSES = ['NEW', 'LEARNING', 'MASTERED'] as const;
const SORT_FIELDS = ['createdAt', 'word', 'level', 'status'] as const;

interface Filters {
  search: string;
  status: string;
  level: string;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
  page: number;
}

const DEFAULT_FILTERS: Filters = {
  search: '',
  status: '',
  level: '',
  sortBy: 'createdAt',
  sortOrder: 'DESC',
  page: 1,
};

export function VocabularyPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isGuest = useGuestMode();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => authApi.me(), retry: false, staleTime: 60_000 });
  const signedIn = !isGuest && meQuery.data !== undefined && meQuery.data !== null;

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<VocabularyItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VocabularyItem | null>(null);

  // Debounce the search box (400 ms) before it hits the query key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const listQuery = useQuery({
    queryKey: ['vocabulary', filters],
    queryFn: () => vocabularyApi.list({
      search: filters.search || undefined,
      status: filters.status || undefined,
      level: filters.level || undefined,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      page: filters.page,
      limit: 20,
    }),
    enabled: signedIn,
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => vocabularyApi.remove(id),
    onSuccess: () => {
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['vocabulary'] });
    },
  });

  function refreshList(): void {
    void queryClient.invalidateQueries({ queryKey: ['vocabulary'] });
  }

  function openCreate(): void {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(entry: VocabularyItem): void {
    setEditing(entry);
    setDialogOpen(true);
  }

  if (!isGuest && !signedIn && !meQuery.isPending) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader title={t('vocabulary.title')} />
        <SignedOutNotice />
      </main>
    );
  }

  if (!isGuest && signedIn) {
    const data = listQuery.data;
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader
          title={t('vocabulary.title')}
          actions={<Button onClick={openCreate}>{t('vocabulary.add')}</Button>}
        />

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('vocabulary.searchPlaceholder')}
            aria-label={t('vocabulary.searchPlaceholder')}
            className="w-full sm:w-64"
          />

          <Select value={filters.status || 'all'} onValueChange={(v) => setFilters((p) => ({ ...p, status: v === 'all' ? '' : v, page: 1 }))}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('vocabulary.filters.allStatuses')}</SelectItem>
              {STATUSES.map((status) => (
                <SelectItem key={status} value={status}>{t(`vocabulary.status.${status}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.level || 'all'} onValueChange={(v) => setFilters((p) => ({ ...p, level: v === 'all' ? '' : v, page: 1 }))}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('vocabulary.filters.allLevels')}</SelectItem>
              {LEVELS.map((level) => (
                <SelectItem key={level} value={level}>{level}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.sortBy} onValueChange={(v) => setFilters((p) => ({ ...p, sortBy: v }))}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SORT_FIELDS.map((field) => (
                <SelectItem key={field} value={field}>{t(`vocabulary.sort.${field}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            aria-label={t('vocabulary.toggleOrder')}
            onClick={() => setFilters((p) => ({ ...p, sortOrder: p.sortOrder === 'ASC' ? 'DESC' : 'ASC' }))}
          >
            {filters.sortOrder === 'ASC' ? '↑' : '↓'}
          </Button>

          {(filters.search || filters.status || filters.level) && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearchInput('');
                setFilters((p) => ({ ...p, search: '', status: '', level: '', page: 1 }));
              }}
            >
              {t('vocabulary.clearFilters')}
            </Button>
          )}
        </div>

        {listQuery.isPending && (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        )}

        {listQuery.isError && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
              <p className="text-sm text-destructive">{t('vocabulary.loadError')}</p>
              <Button variant="outline" onClick={() => listQuery.refetch()}>{t('vocabulary.retry')}</Button>
            </CardContent>
          </Card>
        )}

        {data && data.items.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="font-medium">{t('vocabulary.empty')}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t('vocabulary.emptyHint')}</p>
              <Button className="mt-4" onClick={openCreate}>{t('vocabulary.add')}</Button>
            </CardContent>
          </Card>
        )}

        {data && data.items.length > 0 && (
          <>
            <ul className="flex flex-col gap-2">
              {data.items.map((entry) => (
                <li key={entry.id}>
                  <Card>
                    <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                      <div className="min-w-40 flex-1">
                        <p className="font-semibold">
                          {entry.word}{' '}
                          {entry.transcription && <span className="text-xs text-muted-foreground/70">{entry.transcription}</span>}
                        </p>
                        <p className="text-sm text-foreground">{entry.translation}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {entry.level && <Badge variant="outline">{entry.level}</Badge>}
                        {entry.partOfSpeech && <Badge variant="outline">{t(`vocabulary.pos.${entry.partOfSpeech}`, { defaultValue: entry.partOfSpeech })}</Badge>}
                        <StatusBadge status={entry.status} />
                      </div>
                      <div className="flex gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(entry)}>
                          {t('vocabulary.edit')}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setDeleteTarget(entry)}>
                          {t('vocabulary.delete')}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>{t('vocabulary.total', { total: data.total })}</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filters.page <= 1}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                >
                  {t('vocabulary.prev')}
                </Button>
                <span>{t('vocabulary.page', { page: data.page, pages: data.pages })}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filters.page >= data.pages}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                >
                  {t('vocabulary.next')}
                </Button>
              </div>
            </div>
          </>
        )}

        <VocabularyFormDialog
          key={editing?.id ?? 'create'}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          initial={editing}
          onSaved={refreshList}
        />

        <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>{t('vocabulary.deleteConfirmTitle')}</DialogTitle>
              <DialogDescription>
                {t('vocabulary.deleteConfirmText', { word: deleteTarget?.word })}
              </DialogDescription>
            </DialogHeader>
            {deleteMutation.isError && (
              <p role="alert" className="text-sm text-destructive">
                {deleteMutation.error instanceof Error
                  ? `${t('vocabulary.deleteFailed')}: ${deleteMutation.error.message}`
                  : t('vocabulary.deleteFailed')}
              </p>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                {t('vocabulary.cancel')}
              </Button>
              <Button
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              >
                {deleteMutation.isPending ? t('vocabulary.deleting') : t('vocabulary.delete')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    );
  }

  // Guest demo mode: read-only curated vocabulary with client-side search.
  const visible = demoVocabulary.filter(
    (w) =>
      w.word.toLowerCase().includes(filters.search.toLowerCase()) ||
      w.translation.toLowerCase().includes(filters.search.toLowerCase()),
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader title={t('vocabulary.title')} actions={<DemoBadge />} />

      <Input
        type="search"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        placeholder={t('vocabulary.searchPlaceholder')}
        aria-label={t('vocabulary.searchPlaceholder')}
        className="mb-4 w-full max-w-sm"
      />

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {visible.map((word) => (
          <li key={word.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{word.word}</p>
                <p className="text-xs text-muted-foreground">{word.transcription} · {word.partOfSpeech}</p>
              </div>
              <div className="flex flex-col items-end gap-1 text-xs">
                <span className="rounded bg-primary/10 px-2 py-0.5 text-primary">{word.level}</span>
                <StatusBadge status={word.status} />
              </div>
            </div>
            <p className="mt-2 text-sm text-foreground">{word.translation}</p>
            <p className="mt-1 text-sm text-muted-foreground">{word.definition}</p>
            <p className="mt-2 text-sm italic text-muted-foreground">“{word.example}”</p>
            <p className="text-sm text-muted-foreground">{word.exampleTranslation}</p>
          </li>
        ))}
      </ul>

      {visible.length === 0 && <p className="mt-4 text-sm text-muted-foreground">{t('vocabulary.noMatches')}</p>}

      <p className="mt-6 text-sm text-muted-foreground">{t('vocabulary.demoNote')}</p>
      <GuestRegisterCta />
    </main>
  );
}
