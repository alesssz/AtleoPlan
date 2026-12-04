/*
 * Deleting what a page shows, behind a confirmation: it cannot be undone
 * from the app. The dialog stays open until the server answers (Radix's
 * Action would close it at once), shows a failure in it, and on success
 * leaves for the list, replacing the page: Back must not return to it.
 */
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { FormBanner } from '@/components/FormBanner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

/** What the dialog needs of a TanStack mutation with no variables. */
interface DeleteMutation {
  isPending: boolean
  isError: boolean
  mutate(variables: undefined, options: { onSuccess: () => void }): void
}

interface ConfirmDeleteDialogProps {
  /** The button that opens it; without one, `open` and `onOpenChange` (a menu's item). */
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title: string
  description: string
  errorText: string
  cancelLabel: string
  confirmLabel: string
  mutation: DeleteMutation
  /** Where to go once deleted. */
  leaveTo: string
}

export function ConfirmDeleteDialog(props: ConfirmDeleteDialogProps) {
  const { trigger, open, onOpenChange, title, description, errorText, cancelLabel, confirmLabel, mutation, leaveTo } = props
  const navigate = useNavigate()

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {mutation.isError && <FormBanner variant="error">{errorText}</FormBanner>}
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            pending={mutation.isPending}
            onClick={(event) => {
              event.preventDefault()
              mutation.mutate(undefined, { onSuccess: () => void navigate(leaveTo, { replace: true }) })
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
