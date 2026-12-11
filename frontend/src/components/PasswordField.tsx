/*
 * A password field with an eye that shows what was typed: on a phone's
 * keyboard a typo is easy, and ten characters or more are hard to retype
 * blind. Hidden again on every new screen and when its form is sent; each
 * field has its own eye.
 */
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormField, type FormFieldProps } from '@/components/FormField'

export function PasswordField(props: Omit<FormFieldProps, 'type' | 'action'>) {
  const { t } = useTranslation()
  const [shown, setShown] = useState(false)
  const eye = useRef<HTMLButtonElement>(null)
  const Icon = shown ? EyeOff : Eye

  // A password manager offers to save only what it finds in a password
  // field. The eye sits in the form, so it finds it without the input's ref,
  // which react-hook-form holds; the native listener runs before React's
  useEffect(() => {
    const form = eye.current?.form
    if (!form) return
    const hide = () => setShown(false)
    form.addEventListener('submit', hide)
    return () => form.removeEventListener('submit', hide)
  }, [])

  return (
    <FormField
      {...props}
      type={shown ? 'text' : 'password'}
      // Shown as text, a phone would otherwise capitalise and correct it
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      action={(
        <button
          ref={eye}
          type="button"
          // The focus stays in the input: the phone's keyboard stays open,
          // and NewPasswordField's panel too (Safari never focuses a tapped
          // button, so the input's blur would have nowhere to go). Tab
          // still reaches it
          onMouseDown={event => event.preventDefault()}
          onClick={() => setShown(!shown)}
          aria-label={shown ? t('auth.fields.hidePassword') : t('auth.fields.showPassword')}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Icon aria-hidden="true" className="size-5" />
        </button>
      )}
    />
  )
}
