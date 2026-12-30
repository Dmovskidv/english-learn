import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { vocabularyApi, type VocabularyItem } from '@/lib/api';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const STATUSES = ['NEW', 'LEARNING', 'MASTERED'] as const;
const PARTS_OF_SPEECH = ['noun', 'verb', 'adjective', 'adverb', 'phrase', 'preposition', 'other'] as const;

type FormValues = {
  word: string;
  translation: string;
  definition?: string;
  transcription?: string;
  partOfSpeech?: string;
  example?: string;
  exampleTranslation?: string;
  level?: string;
  status?: (typeof STATUSES)[number];
};

interface VocabularyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present → edit mode; null → create mode. */
  initial?: VocabularyItem | null;
  onSaved: () => void;
}

export function VocabularyFormDialog({ open, onOpenChange, initial, onSaved }: VocabularyFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = initial !== null;

  const schema = useMemo(
    () =>
      z.object({
        word: z.string().trim().min(1, t('vocabulary.validation.wordRequired')).max(100, t('vocabulary.validation.wordMax')),
        translation: z.string().trim().min(1, t('vocabulary.validation.translationRequired')).max(200, t('vocabulary.validation.translationMax')),
        definition: z.string().max(2000, t('vocabulary.validation.definitionMax')).optional(),
        transcription: z.string().max(100, t('vocabulary.validation.transcriptionMax')).optional(),
        partOfSpeech: z.string().max(50).optional(),
        example: z.string().max(500, t('vocabulary.validation.exampleMax')).optional(),
        exampleTranslation: z.string().max(500, t('vocabulary.validation.exampleMax')).optional(),
        level: z.string().optional(),
        status: z.enum(STATUSES).optional(),
      }),
    [t],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      word: initial?.word ?? '',
      translation: initial?.translation ?? '',
      definition: initial?.definition ?? '',
      transcription: initial?.transcription ?? '',
      partOfSpeech: initial?.partOfSpeech ?? '',
      example: initial?.example ?? '',
      exampleTranslation: initial?.exampleTranslation ?? '',
      level: initial?.level ?? '',
      status: initial?.status,
    },
  });

  function optional(value: string | undefined): string | undefined {
    const trimmed = (value ?? '').trim();
    return trimmed === '' ? undefined : trimmed;
  }

  async function onSubmit(values: FormValues): Promise<void> {
    const payload = {
      word: values.word.trim(),
      translation: values.translation.trim(),
      definition: optional(values.definition),
      transcription: optional(values.transcription),
      partOfSpeech: optional(values.partOfSpeech),
      example: optional(values.example),
      exampleTranslation: optional(values.exampleTranslation),
      level: optional(values.level),
      status: values.status,
    };
    try {
      if (isEdit && initial) {
        await vocabularyApi.update(initial.id, payload);
      } else {
        await vocabularyApi.create(payload);
      }
      reset();
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) reset(); onOpenChange(next); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('vocabulary.edit') : t('vocabulary.add')}</DialogTitle>
          <DialogDescription>
            {isEdit ? t('vocabulary.editDescription') : t('vocabulary.addDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="flex flex-col gap-3" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-word">{t('vocabulary.field.word')} *</Label>
              <Input id="v-word" autoComplete="off" {...register('word')} />
              {errors.word && <FieldError message={errors.word.message} />}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="v-transcription">{t('vocabulary.field.transcription')}</Label>
              <Input id="v-transcription" placeholder="/əˈtʃiːv/" {...register('transcription')} />
              {errors.transcription && <FieldError message={errors.transcription.message} />}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="v-translation">{t('vocabulary.field.translation')} *</Label>
            <Input id="v-translation" {...register('translation')} />
            {errors.translation && <FieldError message={errors.translation.message} />}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label>{t('vocabulary.field.partOfSpeech')}</Label>
              <Controller
                control={control}
                name="partOfSpeech"
                render={({ field }) => (
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      {PARTS_OF_SPEECH.map((pos) => (
                        <SelectItem key={pos} value={pos}>{t(`vocabulary.pos.${pos}`)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>{t('vocabulary.field.level')}</Label>
              <Controller
                control={control}
                name="level"
                render={({ field }) => (
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="—" /></SelectTrigger>
                    <SelectContent>
                      {LEVELS.map((level) => (
                        <SelectItem key={level} value={level}>{level}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {isEdit && (
              <div className="flex flex-col gap-1.5">
                <Label>{t('vocabulary.field.status')}</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>{t(`vocabulary.status.${status}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="v-definition">{t('vocabulary.field.definition')}</Label>
            <Textarea id="v-definition" rows={2} {...register('definition')} />
            {errors.definition && <FieldError message={errors.definition.message} />}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="v-example">{t('vocabulary.field.example')}</Label>
            <Textarea id="v-example" rows={2} {...register('example')} />
            {errors.example && <FieldError message={errors.example.message} />}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="v-example-translation">{t('vocabulary.field.exampleTranslation')}</Label>
            <Textarea id="v-example-translation" rows={2} {...register('exampleTranslation')} />
            {errors.exampleTranslation && <FieldError message={errors.exampleTranslation.message} />}
          </div>

          {errors.root && <FieldError message={errors.root.message} />}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { reset(); onOpenChange(false); }}>
              {t('vocabulary.cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('vocabulary.saving') : t('vocabulary.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  return (
    <p role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}
