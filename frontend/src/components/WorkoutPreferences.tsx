/*
 * Profile's workout preferences, the Workout tab, in short groups: Weights
 * (unit, step), Timers (default rest, countdown before a timed set), Sound
 * and vibration, Plans (RPE). Each change is saved at once,
 * optimistically, like the language and the theme.
 *
 * The unit is locked while a workout is in progress: its fields hold text
 * typed in the old unit, and would be read in the new one at Finish. Weights
 * are stored in kilograms, so changing it converts nothing on the server.
 */
import { BellRing, Gauge, Hourglass, ListOrdered, Play, SlidersHorizontal, Timer, Vibrate, Volume1, Volume2, Weight } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCurrentUser, useUpdatePreferences, type User } from '@/api/auth'
import { AppSelect } from '@/components/AppSelect'
import { formatSeconds } from '@/components/plans/plan-format'
import { SettingGroup } from '@/components/SettingGroup'
import { SettingRow } from '@/components/SettingRow'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { loadActiveSession } from '@/components/workout/session-storage'
import { previewTick, previewTone, TIMER_TICKS, TIMER_TONES, type TimerTick, type TimerTone } from '@/lib/alarm'
import { formatWeight } from '@/lib/format'

type WeightUnit = User['weight_unit']

/** 0: no timer. */
const REST_CHOICES = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300]

/** 0: the stopwatch starts at once. */
const COUNTDOWN_CHOICES = [0, 3, 5, 10, 15, 30]

/**
 * The weight steps offered in each unit: the plates gyms have. In kilograms
 * down to 0.5 (a pair of 0.25 kg micro plates) and 1.25 (a pair of 0.625,
 * or one 1.25 on a dumbbell); in pounds the usual 2.5 to 10.
 */
const STEP_CHOICES: Record<WeightUnit, number[]> = {
  kg: [0.5, 1, 1.25, 2, 2.5, 5],
  lb: [1, 2.5, 5, 10],
}

/**
 * The step a unit starts with when the unit changes: 2.5 kg, or 5 lb (2.5 lb
 * is less than half of 2.5 kg, too fine a step for most gyms).
 */
const DEFAULT_STEP: Record<WeightUnit, number> = { kg: 2.5, lb: 5 }

/** Two decimals, as the account holds it, so the Select finds it: 5 → "5.00". */
function stepValue(step: number): string {
  return step.toFixed(2)
}

/**
 * Adds the account's value, in order, when it is not among the choices, so the
 * Select can always show it.
 */
function withCurrent(choices: number[], current: number): number[] {
  return choices.includes(current) ? choices : [...choices, current].sort((a, b) => a - b)
}

export function WorkoutPreferences() {
  const { t, i18n } = useTranslation()
  const language = i18n.language
  const { data: user } = useCurrentUser()
  const updatePreferences = useUpdatePreferences()
  // The unit is locked while a workout is in progress on this phone
  const [busy] = useState(() => loadActiveSession() !== null)
  const unitId = useId()
  const restId = useId()
  const countdownId = useId()
  const stepId = useId()
  const soundId = useId()
  const vibrationId = useId()
  const rpeId = useId()

  if (!user) return null
  const unit = user.weight_unit
  const step = Number(user.weight_step)

  /**
   * With the step that suits the new unit, in one request: 2.5 chosen in
   * kilograms would be a much finer 2.5 lb.
   */
  function changeUnit(next: WeightUnit) {
    if (next === unit) return
    updatePreferences.mutate({ weight_unit: next, weight_step: stepValue(DEFAULT_STEP[next]) })
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingGroup title={t('preferences.groups.weights')}>
        <SettingRow icon={Weight} label={t('preferences.unit')} description={busy ? t('preferences.unitBusy') : t('preferences.unitHint')} controlId={unitId}>
          <AppSelect
            id={unitId}
            value={unit}
            disabled={busy}
            onValueChange={value => changeUnit(value as WeightUnit)}
            options={[{ value: 'kg', label: t('preferences.kg') }, { value: 'lb', label: t('preferences.lb') }]}
            className="sm:w-56"
          />
        </SettingRow>
        <SettingRow icon={SlidersHorizontal} label={t('preferences.step')} description={t('preferences.stepHint')} controlId={stepId}>
          <AppSelect
            id={stepId}
            value={stepValue(step)}
            onValueChange={value => updatePreferences.mutate({ weight_step: value })}
            options={withCurrent(STEP_CHOICES[unit], step).map(choice => ({ value: stepValue(choice), label: formatWeight(choice, language, unit) }))}
            className="sm:w-56"
          />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('preferences.groups.timers')}>
        <SettingRow icon={Timer} label={t('preferences.rest')} description={t('preferences.restHint')} controlId={restId}>
          <AppSelect
            id={restId}
            value={String(user.default_rest_seconds)}
            onValueChange={value => updatePreferences.mutate({ default_rest_seconds: Number(value) })}
            options={withCurrent(REST_CHOICES, user.default_rest_seconds).map(seconds => ({ value: String(seconds), label: seconds === 0 ? t('preferences.restNone') : formatSeconds(seconds, language) }))}
            className="sm:w-56"
          />
        </SettingRow>
        <SettingRow icon={Hourglass} label={t('preferences.countdown')} description={t('preferences.countdownHint')} controlId={countdownId}>
          <AppSelect
            id={countdownId}
            value={String(user.countdown_seconds)}
            onValueChange={value => updatePreferences.mutate({ countdown_seconds: Number(value) })}
            options={withCurrent(COUNTDOWN_CHOICES, user.countdown_seconds).map(seconds => ({ value: String(seconds), label: seconds === 0 ? t('preferences.countdownNone') : formatSeconds(seconds, language) }))}
            className="sm:w-56"
          />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('preferences.groups.sound')}>
        <SettingRow icon={Volume2} label={t('preferences.sound')} description={t('preferences.soundHint')} inline controlId={soundId}>
          <Switch id={soundId} size="lg" checked={user.timer_sound} onCheckedChange={checked => updatePreferences.mutate({ timer_sound: checked })} />
        </SettingRow>
        <ToneRows user={user} />
        <SettingRow icon={Vibrate} label={t('preferences.vibration')} description={t('preferences.vibrationHint')} inline controlId={vibrationId}>
          <Switch id={vibrationId} size="lg" checked={user.timer_vibration} onCheckedChange={checked => updatePreferences.mutate({ timer_vibration: checked })} />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('preferences.groups.plans')}>
        <SettingRow icon={Gauge} label={t('preferences.rpe')} description={t('preferences.rpeHint')} inline controlId={rpeId}>
          <Switch id={rpeId} size="lg" checked={user.show_rpe} onCheckedChange={checked => updatePreferences.mutate({ show_rpe: checked })} />
        </SettingRow>
      </SettingGroup>
    </div>
  )
}

/**
 * Which sound ends a rest, which counts "3, 2, 1", and how loud: off with the
 * sound. Choosing one plays it, and so does ▶; both are taps, which a phone
 * needs before a page may make a sound.
 */
function ToneRows({ user }: { user: User }) {
  const { t } = useTranslation()
  const { mutate: savePreferences } = useUpdatePreferences()
  const toneId = useId()
  const tickId = useId()
  const volumeId = useId()
  // The slider's position while it moves: saved once it rests, rather than a
  // request for every step
  const [moving, setMoving] = useState<number | null>(null)
  const tone = user.timer_tone ?? 'beeps'
  const tick = user.timer_tick ?? 'beep'
  const volume = moving ?? user.timer_volume ?? 50

  useEffect(() => {
    if (moving === null) return
    const timer = setTimeout(() => {
      savePreferences({ timer_volume: moving })
      setMoving(null)
    }, 400)
    return () => clearTimeout(timer)
  }, [moving, savePreferences])

  return (
    <>
      <SettingRow icon={BellRing} label={t('preferences.tone')} description={t('preferences.toneHint')} controlId={toneId}>
        <div className="flex gap-2 sm:w-56">
          <AppSelect
            id={toneId}
            value={tone}
            disabled={!user.timer_sound}
            onValueChange={(next) => {
              savePreferences({ timer_tone: next as TimerTone })
              previewTone(next as TimerTone, volume)
            }}
            options={TIMER_TONES.map(option => ({ value: option, label: t(`preferences.tones.${option}`) }))}
            className="flex-1"
          />
          <Button variant="outline" size="icon-xl" aria-label={t('preferences.toneListen')} disabled={!user.timer_sound} onClick={() => previewTone(tone, volume)}>
            <Play aria-hidden="true" />
          </Button>
        </div>
      </SettingRow>
      <SettingRow icon={ListOrdered} label={t('preferences.tick')} description={t('preferences.tickHint')} controlId={tickId}>
        <div className="flex gap-2 sm:w-56">
          <AppSelect
            id={tickId}
            value={tick}
            disabled={!user.timer_sound}
            onValueChange={(next) => {
              savePreferences({ timer_tick: next as TimerTick })
              previewTick(next as TimerTick, volume)
            }}
            options={TIMER_TICKS.map(option => ({ value: option, label: t(`preferences.ticks.${option}`) }))}
            className="flex-1"
          />
          <Button variant="outline" size="icon-xl" aria-label={t('preferences.tickListen')} disabled={!user.timer_sound} onClick={() => previewTick(tick, volume)}>
            <Play aria-hidden="true" />
          </Button>
        </div>
      </SettingRow>
      <SettingRow icon={Volume1} label={t('preferences.volume')} description={t('preferences.volumeHint')} controlId={volumeId}>
        <div className="flex h-12 items-center gap-3 sm:w-56">
          <input
            id={volumeId}
            type="range"
            min={0}
            max={100}
            step={10}
            value={volume}
            disabled={!user.timer_sound}
            onChange={event => setMoving(Number(event.target.value))}
            aria-valuetext={`${volume}%`}
            className="h-12 min-w-0 flex-1 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
          <span aria-hidden="true" className="w-11 text-right text-sm text-muted-foreground tabular-nums">{`${volume}%`}</span>
        </div>
      </SettingRow>
    </>
  )
}
