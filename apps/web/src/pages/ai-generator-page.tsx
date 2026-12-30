import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  aiApi,
  vocabularyApi,
  type GeneratedVocabularyItem,
} from '../lib/api';
import { authApi } from '../lib/auth';
import { useGuestMode } from '../features/guest/guest-mode';
import { PageHeader } from '../components/page-header';
import { DemoBadge } from '../components/demo-badge';
import { SignedOutNotice, GuestRegisterCta } from '../components/layout/auth-notices';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent } from '../components/ui/card';
import { cn } from '../lib/utils';

const TOPICS = ['business', 'daily', 'technology', 'travel', 'education', 'work'] as const;
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

interface EditableItem extends GeneratedVocabularyItem {
  key: string;
  selected: boolean;
}

interface SaveSummary {
  saved: number;
  duplicates: number;
  failed: number;
}

export function AiGeneratorPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isGuest = useGuestMode();
  const meQuery = useQuery({ queryKey: ['me'], queryFn: () => authApi.me(), retry: false, staleTime: 60_000 });
  const signedIn = !isGuest && meQuery.data !== undefined && meQuery.data !== null;

  // --- generator parameters ---
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState('B1');
  const [topic, setTopic] = useState('business');
  const [customTopic, setCustomTopic] = useState('');
  const [contentType, setContentType] = useState<'word' | 'phrase'>('word');

  // --- results ---
  const [items, setItems] = useState<EditableItem[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [summary, setSummary] = useState<SaveSummary | null>(null);

  const generateMutation = useMutation({
    mutationFn: () =>
      aiApi.generate({ count, level, topic: topic === 'custom' ? customTopic : topic, contentType }),
    onSuccess: (data) => {
      setSummary(null);
      setEditingKey(null);
      setItems(
        data.items.map((item, index) => ({ ...item, key: `${index}-${item.word}`, selected: true })),
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (selected: EditableItem[]): Promise<SaveSummary> => {
      let saved = 0;
      let duplicates = 0;
      let failed = 0;
      for (const item of selected) {
        try {
          await vocabularyApi.create({
            word: item.word,
            translation: item.translation,
            definition: item.definition || undefined,
            transcription: item.transcription || undefined,
            partOfSpeech: item.partOfSpeech || undefined,
            example: item.example || undefined,
            exampleTranslation: item.exampleTranslation || undefined,
            level: item.level || undefined,
          });
          saved++;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          if (message.includes('already')) {
            duplicates++;
          } else {
            failed++;
          }
        }
      }
      return { saved, duplicates, failed };
    },
    onSuccess: (result) => {
      setSummary(result);
      void queryClient.invalidateQueries({ queryKey: ['vocabulary'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const enrichMutation = useMutation({
    mutationFn: (item: EditableItem) => aiApi.enrich({ word: item.word }),
    onSuccess: (enriched) => {
      setItems((prev) =>
        prev.map((item) =>
          item.key === editingKey || item.word.trim().toLowerCase() === enriched.word.trim().toLowerCase()
            ? {
                ...item,
                definition: item.definition || enriched.definition,
                transcription: item.transcription || enriched.transcription,
                partOfSpeech: item.partOfSpeech || enriched.partOfSpeech,
                example: item.example || enriched.example,
                exampleTranslation: item.exampleTranslation || enriched.exampleTranslation,
              }
            : item,
        ),
      );
    },
  });

  function toggleSelected(key: string): void {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, selected: !item.selected } : item)),
    );
  }

  function updateItem(key: string, patch: Partial<EditableItem>): void {
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  const selectedItems = items.filter((item) => item.selected);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader title={t('generator.title')} actions={<DemoBadge />} />

      {!meQuery.data && !isGuest && !meQuery.isPending && <SignedOutNotice />}

      {signedIn && (
        <>
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="g-count">{t('generator.count')}</Label>
                  <Input
                    id="g-count"
                    type="number"
                    min={1}
                    max={10}
                    value={count}
                    onChange={(e) => setCount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>{t('generator.level')}</Label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="rounded border px-3 py-2 text-sm"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>{t('generator.topic')}</Label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="rounded border px-3 py-2 text-sm"
                  >
                    {TOPICS.map((topicItem) => (
                      <option key={topicItem} value={topicItem}>{t(`generator.topics.${topicItem}`)}</option>
                    ))}
                    <option value="custom">{t('generator.topics.custom')}</option>
                  </select>
                </div>

                {topic === 'custom' && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="g-custom">{t('generator.customTopic')}</Label>
                    <Input
                      id="g-custom"
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      maxLength={50}
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <span className="text-sm">{t('generator.type')}</span>
                  <div className="flex gap-2">
                    {(['word', 'phrase'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={contentType === type}
                        onClick={() => setContentType(type)}
                        className={cn(
                          'rounded border px-3 py-2 text-sm',
                          contentType === type ? 'border-primary bg-primary/10' : 'hover:bg-accent',
                        )}
                      >
                        {t(`generator.type${type === 'word' ? 'Word' : 'Phrase'}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {generateMutation.isError && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {generateMutation.error instanceof Error ? generateMutation.error.message : t('generator.generateError')}
                </p>
              )}

              <Button className="mt-4" disabled={generateMutation.isPending} onClick={() => generateMutation.mutate()}>
                {generateMutation.isPending ? t('generator.generating') : t('generator.generate')}
              </Button>
            </CardContent>
          </Card>

          {items.length > 0 && (
            <Card className="mt-4">
              <CardContent className="p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{t('generator.selectToSave')}</h2>
                  <Button
                    disabled={saveMutation.isPending || selectedItems.length === 0}
                    onClick={() => saveMutation.mutate(selectedItems)}
                  >
                    {saveMutation.isPending
                      ? t('vocabulary.saving')
                      : `${t('generator.save')} (${selectedItems.length})`}
                  </Button>
                </div>

                {saveMutation.isError && (
                  <p role="alert" className="mb-3 text-sm text-destructive">
                    {t('generator.saveError')}
                  </p>
                )}

                {summary && (
                  <p className="mb-3 text-sm text-success">
                    {t('generator.saveSummary', { ...summary })}
                  </p>
                )}

                <ul className="flex flex-col divide-y">
                  {items.map((item) => {
                    const isEditing = editingKey === item.key;
                    return (
                      <li key={item.key} className="py-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={() => toggleSelected(item.key)}
                            aria-label={item.word}
                            className="mt-1"
                          />

                          <div className="flex-1">
                            {isEditing ? (
                              <div className="flex flex-col gap-2">
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                  <Input
                                    value={item.word}
                                    onChange={(e) => updateItem(item.key, { word: e.target.value })}
                                    aria-label={t('vocabulary.field.word')}
                                  />
                                  <Input
                                    value={item.translation}
                                    onChange={(e) => updateItem(item.key, { translation: e.target.value })}
                                    aria-label={t('vocabulary.field.translation')}
                                  />
                                  <Input
                                    value={item.transcription}
                                    onChange={(e) => updateItem(item.key, { transcription: e.target.value })}
                                    placeholder="/..."
                                    aria-label={t('vocabulary.field.transcription')}
                                  />
                                </div>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                  <Input
                                    value={item.partOfSpeech}
                                    onChange={(e) => updateItem(item.key, { partOfSpeech: e.target.value })}
                                    placeholder={t('vocabulary.field.partOfSpeech')}
                                    aria-label={t('vocabulary.field.partOfSpeech')}
                                  />
                                  <select
                                    value={item.level}
                                    onChange={(e) => updateItem(item.key, { level: e.target.value })}
                                    className="rounded border px-3 py-2 text-sm"
                                    aria-label={t('vocabulary.field.level')}
                                  >
                                    {LEVELS.map((l) => (
                                      <option key={l} value={l}>{l}</option>
                                    ))}
                                  </select>
                                  <div />
                                </div>
                                <Textarea
                                  rows={2}
                                  value={item.definition}
                                  onChange={(e) => updateItem(item.key, { definition: e.target.value })}
                                  placeholder={t('vocabulary.field.definition')}
                                />
                                <Textarea
                                  rows={2}
                                  value={item.example}
                                  onChange={(e) => updateItem(item.key, { example: e.target.value })}
                                  placeholder={t('vocabulary.field.example')}
                                />
                                <Textarea
                                  rows={2}
                                  value={item.exampleTranslation}
                                  onChange={(e) => updateItem(item.key, { exampleTranslation: e.target.value })}
                                  placeholder={t('vocabulary.field.exampleTranslation')}
                                />
                              </div>
                            ) : (
                              <>
                                <p className="font-semibold">
                                  {item.word}{' '}
                                  <span className="text-xs text-muted-foreground">{item.transcription}</span>
                                </p>
                                <p className="text-sm text-foreground">{item.translation}</p>
                                <p className="text-sm text-muted-foreground">{item.definition}</p>
                                <p className="mt-1 text-sm italic text-muted-foreground">“{item.example}”</p>
                                <p className="text-sm text-muted-foreground">{item.exampleTranslation}</p>
                              </>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1.5">
                            <span className="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">{item.level}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={enrichMutation.isPending}
                              onClick={() => {
                                setEditingKey(item.key);
                                enrichMutation.mutate(item);
                              }}
                            >
                              {t('generator.enrich')}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingKey(isEditing ? null : item.key)}
                            >
                              {isEditing ? t('generator.done') : t('generator.edit')}
                            </Button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {isGuest && <GuestDemoGenerator />}

      <p className="mt-4 text-sm text-muted-foreground">{t('generator.demoNote')}</p>
    </main>
  );
}

function GuestDemoGenerator() {
  const { t } = useTranslation();
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState('B1');
  const [topic, setTopic] = useState('business');
  const [customTopic, setCustomTopic] = useState('');
  const [contentType, setContentType] = useState<'word' | 'phrase'>('word');
  const [items, setItems] = useState<GeneratedVocabularyItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Client-side mock mirror of the backend MockAIProvider (guests do not
  // call authenticated endpoints; spec §3.2).
  const demoPool = [
    { word: 'proposal', translation: 'предложение, план', definition: 'A formal plan or suggestion.', transcription: '/prəˈpəʊzl/', partOfSpeech: 'noun', example: 'The team submitted a proposal to the client.', exampleTranslation: 'Команда передала клиенту предложение.', topics: ['business', 'work'] },
    { word: 'negotiate', translation: 'вести переговоры', definition: 'To discuss something to reach an agreement.', transcription: '/nɪˈɡəʊʃieɪt/', partOfSpeech: 'verb', example: 'They negotiated a better price.', exampleTranslation: 'Они договорились о лучшей цене.', topics: ['business', 'work'] },
    { word: 'commute', translation: 'ездить на работу', definition: 'To travel regularly between home and work.', transcription: '/kəˈmjuːt/', partOfSpeech: 'verb', example: 'I commute to the office by bike.', exampleTranslation: 'Я езжу в офис на велосипеде.', topics: ['daily', 'work'] },
    { word: 'groceries', translation: 'продукты', definition: 'Food and other goods sold at a store.', transcription: '/ˈɡrəʊsəriz/', partOfSpeech: 'noun', example: 'I buy groceries twice a week.', exampleTranslation: 'Я покупаю продукты дважды в неделю.', topics: ['daily'] },
    { word: 'retrieve', translation: 'извлекать', definition: 'To get data or something back.', transcription: '/rɪˈtriːv/', partOfSpeech: 'verb', example: 'The app retrieves your saved words.', exampleTranslation: 'Приложение получает ваши сохранённые слова.', topics: ['technology'] },
    { word: 'itinerary', translation: 'маршрут поездки', definition: 'A detailed plan for a journey.', transcription: '/aɪˈtɪnərəri/', partOfSpeech: 'noun', example: 'Our itinerary includes two days in Rome.', exampleTranslation: 'Наш маршрут включает два дня в Риме.', topics: ['travel'] },
    { word: 'scholarship', translation: 'стипендия', definition: 'Money given to a student to pay for study.', transcription: '/ˈskɒləʃɪp/', partOfSpeech: 'noun', example: 'She won a scholarship to study abroad.', exampleTranslation: 'Она получила стипендию на учёбу за границей.', topics: ['education'] },
    { word: 'workload', translation: 'объём работы', definition: 'The amount of work a person has to do.', transcription: '/ˈwɜːkləʊd/', partOfSpeech: 'noun', example: 'My workload doubled before the holidays.', exampleTranslation: 'Моя нагрузка удвоилась перед праздниками.', topics: ['work', 'business'] },
    { word: 'boarding pass', translation: 'посадочный талон', definition: 'A document that allows you to get on a plane.', transcription: '/ˈbɔːdɪŋ pɑːs/', partOfSpeech: 'phrase', example: 'Keep your boarding pass until you land.', exampleTranslation: 'Сохраняйте посадочный талон до посадки.', topics: ['travel'] },
    { word: 'take notes', translation: 'делать записи', definition: 'To write down important information.', transcription: '/teɪk nəʊts/', partOfSpeech: 'phrase', example: 'Take notes during the lecture.', exampleTranslation: 'Делайте записи во время лекции.', topics: ['education'] },
  ];

  function handleGenerate(): void {
    const topicKey = topic === 'custom' ? customTopic.trim().toLowerCase() : topic;
    const matched = demoPool.filter(
      (item) =>
        (item.topics.includes(topicKey) || topic === 'custom') &&
        (contentType === 'phrase' ? item.word.includes(' ') : !item.word.includes(' ')),
    );
    const pool = matched.length > 0 ? matched : demoPool.filter((item) =>
      contentType === 'phrase' ? item.word.includes(' ') : !item.word.includes(' '),
    );
    const generated = pool.slice(0, Math.min(count, pool.length)).map(({ topics: _t, ...item }) => {
      void _t;
      return { ...item, level };
    });
    setItems(generated);
    setSelected(new Set(generated.map((item) => item.word)));
  }

  function toggleSelected(word: string): void {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(word)) {
        next.delete(word);
      } else {
        next.add(word);
      }
      return next;
    });
  }

  return (
    <>
      <Card className="mt-4">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gd-count">{t('generator.count')}</Label>
              <Input
                id="gd-count"
                type="number"
                min={1}
                max={10}
                value={count}
                onChange={(e) => setCount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t('generator.level')}</Label>
              <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded border px-3 py-2 text-sm">
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t('generator.topic')}</Label>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded border px-3 py-2 text-sm">
                {TOPICS.map((topicItem) => (
                  <option key={topicItem} value={topicItem}>{t(`generator.topics.${topicItem}`)}</option>
                ))}
                <option value="custom">{t('generator.topics.custom')}</option>
              </select>
            </div>
            {topic === 'custom' && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="gd-custom">{t('generator.customTopic')}</Label>
                <Input id="gd-custom" value={customTopic} onChange={(e) => setCustomTopic(e.target.value)} maxLength={50} />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <span className="text-sm">{t('generator.type')}</span>
              <div className="flex gap-2">
                {(['word', 'phrase'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={contentType === type}
                    onClick={() => setContentType(type)}
                    className={cn(
                      'rounded border px-3 py-2 text-sm',
                      contentType === type ? 'border-primary bg-primary/10' : 'hover:bg-accent',
                    )}
                  >
                    {t(`generator.type${type === 'word' ? 'Word' : 'Phrase'}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Button className="mt-4" onClick={handleGenerate}>{t('generator.generate')}</Button>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <h2 className="mb-2 font-semibold">{t('generator.selectToSave')}</h2>
            <ul className="flex flex-col divide-y">
              {items.map((item) => (
                <li key={item.word} className="flex items-start gap-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(item.word)}
                    onChange={() => toggleSelected(item.word)}
                    aria-label={item.word}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="font-semibold">
                      {item.word} <span className="text-xs text-muted-foreground">{item.transcription}</span>
                    </p>
                    <p className="text-sm text-foreground">{item.translation}</p>
                    <p className="text-sm text-muted-foreground">{item.definition}</p>
                    <p className="mt-1 text-sm italic text-muted-foreground">“{item.example}”</p>
                    <p className="text-sm text-muted-foreground">{item.exampleTranslation}</p>
                  </div>
                  <span className="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">{item.level}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center gap-3">
              <Button disabled>{`${t('generator.save')} (${selected.size})`}</Button>
              <p className="text-sm text-muted-foreground">{t('generator.saveNoteGuest')}</p>
            </div>
            <GuestRegisterCta />
          </CardContent>
        </Card>
      )}
    </>
  );
}
