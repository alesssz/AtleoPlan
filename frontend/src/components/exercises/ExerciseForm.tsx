/*
 * The exercise editor's form, used by the editor page and inside the plan
 * editor's exercise picker. Photos are not part of it: each photo change is
 * sent at once (ExercisePhotoManager).
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useEquipment } from '@/api/equipment'
import { LOGGING_TYPES, type Exercise, type ExerciseInput } from '@/api/exercises'
import { useMuscles } from '@/api/muscles'
import { AppSelect } from '@/components/AppSelect'
import { FormActions } from '@/components/FormActions'
import { FormBanner } from '@/components/FormBanner'
import { FormField } from '@/components/FormField'
import { FormSection } from '@/components/FormSection'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { FALLBACK_LANGUAGE, isLanguage, LANGUAGE_NAMES } from '@/i18n/languages'
import { showRequestError } from '@/lib/form'
import { exerciseFormSchema, toExerciseInput, type ExerciseFormValues } from './exercise-form'

interface ExerciseFormProps {
  defaultValues: ExerciseFormValues
  save: (input: ExerciseInput) => Promise<Exercise>
  onSaved: (exercise: Exercise) => void
  submitLabel: string
  cancelTo?: string
  /** Replaces the Cancel link, inside the exercise picker. */
  onCancel?: () => void
}

/** The fields the API may refuse one by one: their messages go under them. */
const SERVER_FIELDS = ['name', 'description', 'instructions', 'logging_type', 'equipment_id', 'youtube_url'] as const

export function ExerciseForm({ defaultValues, save, onSaved, submitLabel, cancelTo, onCancel }: ExerciseFormProps) {
  const { t, i18n } = useTranslation()
  const muscles = useMuscles(i18n.language)
  const equipment = useEquipment(i18n.language)
  // The language the exercise is written in: the app's
  const language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : FALLBACK_LANGUAGE

  const form = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema(t)),
    defaultValues,
  })
  const { errors, isSubmitting } = form.formState
  // Watched, so its tick below is disabled at once
  const primaryMuscle = useWatch({ control: form.control, name: 'primary_muscle' })

  const ids = {
    description: useId(),
    instructions: useId(),
    instructionsHint: useId(),
    primary: useId(),
    secondary: useId(),
    equipment: useId(),
    logging: useId(),
  }

  async function onSubmit(values: ExerciseFormValues) {
    try {
      onSaved(await save(toExerciseInput(values)))
    }
    catch (error) {
      // Laravel's 422 under each field; anything else at the top
      showRequestError(error, form.setError, SERVER_FIELDS, t)
    }
  }

  return (
    // noValidate: the messages come from the schema, translated. A form with
    // sections (D1.5), laid out by its own width, not the screen's: in the
    // plan editor's picker it sits in a narrow window
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="@container flex flex-col gap-6">
      {errors.root?.message && <FormBanner variant="error">{errors.root.message}</FormBanner>}

      <div className="flex flex-col divide-y">
        <FormSection
          title={t('exercises.editor.exerciseSection')}
          description={`${t('exercises.editor.languageHint', { language: LANGUAGE_NAMES[language] })} ${t('exercises.editor.exerciseSectionHint')}`}
        >
          <FormField label={t('exercises.editor.name')} error={errors.name?.message} autoComplete="off" {...form.register('name')} />

          <div className="flex flex-col gap-2">
            <Label htmlFor={ids.description}>{t('exercises.editor.description')}</Label>
            <Textarea
              id={ids.description}
              rows={3}
              aria-invalid={errors.description ? true : undefined}
              className="rounded-xl"
              {...form.register('description')}
            />
            {errors.description && <p role="alert" className="text-sm text-destructive">{errors.description.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={ids.instructions}>{t('exercises.editor.instructions')}</Label>
            <Textarea id={ids.instructions} rows={5} aria-describedby={ids.instructionsHint} className="rounded-xl" {...form.register('instructions')} />
            <p id={ids.instructionsHint} className="text-sm text-muted-foreground">{t('exercises.editor.instructionsHint')}</p>
            {errors.instructions && <p role="alert" className="text-sm text-destructive">{errors.instructions.message}</p>}
          </div>
        </FormSection>

        <FormSection title={t('exercises.editor.loggingSection')} description={t('exercises.editor.loggingSectionHint')}>
          <div className="flex flex-col gap-2 @md:max-w-72">
            <Label htmlFor={ids.logging}>{t('exercises.editor.loggingType')}</Label>
            <Controller
              control={form.control}
              name="logging_type"
              render={({ field }) => (
                <AppSelect id={ids.logging} value={field.value} onValueChange={field.onChange} options={LOGGING_TYPES.map(type => ({ value: type, label: t(`exercises.logging.${type}`) }))} />
              )}
            />
          </div>
        </FormSection>

        <FormSection title={t('exercises.editor.musclesSection')} description={t('exercises.editor.musclesSectionHint')}>
          <div className="grid gap-4 @xl:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor={ids.primary}>{t('exercises.editor.primaryMuscle')}</Label>
              <Controller
                control={form.control}
                name="primary_muscle"
                render={({ field }) => (
                  <AppSelect
                    id={ids.primary}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={[{ value: '', label: t('exercises.editor.noMuscle') }, ...(muscles.data ?? []).map(muscle => ({ value: String(muscle.id), label: muscle.name }))]}
                  />
                )}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={ids.equipment}>{t('exercises.editor.equipment')}</Label>
              <Controller
                control={form.control}
                name="equipment_id"
                render={({ field }) => (
                  <AppSelect
                    id={ids.equipment}
                    value={field.value}
                    onValueChange={field.onChange}
                    invalid={errors.equipment_id !== undefined}
                    options={[{ value: '', label: t('exercises.editor.noEquipment') }, ...(equipment.data ?? []).map(item => ({ value: String(item.id), label: item.name }))]}
                  />
                )}
              />
              {errors.equipment_id && <p role="alert" className="text-sm text-destructive">{errors.equipment_id.message}</p>}
            </div>
          </div>

          <Controller
            control={form.control}
            name="secondary_muscles"
            render={({ field }) => (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 text-sm font-medium">{t('exercises.editor.secondaryMuscles')}</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 @xl:grid-cols-3">
                  {(muscles.data ?? []).map((muscle) => {
                    const id = `${ids.secondary}-${muscle.id}`
                    const isPrimary = String(muscle.id) === primaryMuscle
                    return (
                      <div key={muscle.id} className="flex min-h-8 items-center gap-3">
                        <Checkbox
                          id={id}
                          // The main muscle cannot be secondary as well
                          checked={!isPrimary && field.value.includes(muscle.id)}
                          disabled={isPrimary}
                          onCheckedChange={checked => field.onChange(
                            checked ? [...field.value, muscle.id] : field.value.filter(value => value !== muscle.id),
                          )}
                        />
                        <Label htmlFor={id} className="font-normal">{muscle.name}</Label>
                      </div>
                    )
                  })}
                </div>
              </fieldset>
            )}
          />
        </FormSection>

        <FormSection title={t('exercises.editor.videoSection')} description={t('exercises.editor.videoSectionHint')}>
          <FormField
            label={t('exercises.editor.youtube')}
            type="url"
            inputMode="url"
            placeholder={t('exercises.editor.youtubeHint')}
            error={errors.youtube_url?.message}
            {...form.register('youtube_url')}
          />
        </FormSection>
      </div>

      {/* The same bar as every editor's (D1.5): Cancel, then Save. In the
          plan editor's picker the form is in a window: no tab bar under it */}
      <FormActions inDialog={onCancel !== undefined}>
        {onCancel
          ? <Button type="button" size="xl" variant="outline" onClick={onCancel}>{t('exercises.editor.cancel')}</Button>
          : (
              <Button asChild size="xl" variant="outline">
                <Link to={cancelTo ?? '/exercises'}>{t('exercises.editor.cancel')}</Link>
              </Button>
            )}
        <Button type="submit" size="xl" pending={isSubmitting}>{submitLabel}</Button>
      </FormActions>
    </form>
  )
}
