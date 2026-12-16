import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ExercisePhoto } from '@/api/exercises'
import { fakeApi, ok, renderRoutes } from '@/test/auth-helpers'
import { fakeUploads, fixedLists, testExercise } from '@/test/exercise-helpers'
import { ExerciseDetailPage } from './ExerciseDetailPage'
import { ExerciseEditorPage } from './ExerciseEditorPage'

const routes = [
  { path: 'exercises', element: <p>the list</p> },
  { path: 'exercises/:id', element: <ExerciseDetailPage /> },
  { path: 'exercises/:id/edit', element: <ExerciseEditorPage /> },
]

function photo(id: number): ExercisePhoto {
  return { id, url: `/storage/${id}/conversions/photo-large.webp`, thumb_url: `/storage/${id}/conversions/photo-thumb.webp` }
}

/**
 * A fake server for exercise 7 that remembers its photos, so the exercise read
 * again after a change shows them, as the real one does. Uploads go through
 * XMLHttpRequest: fakeUploads, not fakeApi.
 */
function exerciseServer(start: ExercisePhoto[]) {
  const state = { photos: [...start] }
  const fake = fakeApi({
    ...fixedLists,
    'GET /api/exercises/7': () => (ok(testExercise({ id: 7, is_mine: true, photos: state.photos }))),
    'PUT /api/exercises/7/photos': () => (ok(state.photos)),
  })
  return { state, fake }
}

describe('the photos of my exercise', () => {
  it('uploads a photo with its bar, then shows it as the cover', async () => {
    const { state } = exerciseServer([])
    // Each upload adds photo 21 to the server, and answers with it
    const sent = fakeUploads(() => {
      state.photos.push(photo(21))
      return { status: 201, body: { data: photo(21) } }
    })
    renderRoutes(routes, '/exercises/7/edit')
    const user = userEvent.setup()

    const input = await screen.findByLabelText(/Add photos/)
    await user.upload(input, new File(['jpeg bytes'], 'IMG_1.jpg', { type: 'image/jpeg' }))

    expect(await screen.findByText('Cover')).toBeInTheDocument()
    expect(sent).toHaveLength(1)
    expect(sent[0]?.path).toBe('/api/exercises/7/photos')
    expect((sent[0]?.form.get('photo') as File).name).toBe('IMG_1.jpg')
  })

  it('uploads where the browser gives no crypto.randomUUID (a phone on the computer\'s address, plain http)', async () => {
    const { state } = exerciseServer([])
    const sent = fakeUploads(() => {
      state.photos.push(photo(21))
      return { status: 201, body: { data: photo(21) } }
    })
    const original = crypto.randomUUID
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true })
    try {
      renderRoutes(routes, '/exercises/7/edit')
      const user = userEvent.setup()

      await user.upload(await screen.findByLabelText(/Add photos/), new File(['jpeg bytes'], 'IMG_1.jpg', { type: 'image/jpeg' }))

      expect(await screen.findByText('Cover')).toBeInTheDocument()
      expect(sent).toHaveLength(1)
    }
    finally {
      Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true })
    }
  })

  it('refuses a HEIC photo and one over 10 MB before sending them', async () => {
    exerciseServer([])
    const sent = fakeUploads({ status: 201, body: { data: photo(21) } })
    renderRoutes(routes, '/exercises/7/edit')
    // applyAccept: false lets the test pick a file the input's `accept` would hide
    const user = userEvent.setup({ applyAccept: false })

    const input = await screen.findByLabelText(/Add photos/)
    await user.upload(input, new File(['x'], 'IMG_2.heic', { type: 'image/heic' }))
    expect(await screen.findByText('«IMG_2.heic» is not a JPEG, PNG or WebP photo.')).toBeInTheDocument()

    // A file whose size says 11 MB, without 11 MB of content
    const big = new File(['x'], 'big.jpg', { type: 'image/jpeg' })
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 })
    await user.upload(input, big)
    expect(await screen.findByText('«big.jpg» is over 10 MB.')).toBeInTheDocument()

    expect(sent).toHaveLength(0)
  })

  it('shows the server\'s reason when an upload fails, and tries again', async () => {
    const { state } = exerciseServer([])
    // The first upload is refused, the second accepted
    let calls = 0
    fakeUploads(() => {
      calls += 1
      if (calls === 1) return { status: 422, body: { message: 'Invalid', errors: { photo: ['The photo field must be an image.'] } } }
      state.photos.push(photo(22))
      return { status: 201, body: { data: photo(22) } }
    })
    renderRoutes(routes, '/exercises/7/edit')
    const user = userEvent.setup()

    await user.upload(await screen.findByLabelText(/Add photos/), new File(['x'], 'odd.jpg', { type: 'image/jpeg' }))
    expect(await screen.findByText('The photo field must be an image.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try odd.jpg again' }))
    expect(await screen.findByText('Cover')).toBeInTheDocument()
    expect(screen.queryByText('The photo field must be an image.')).not.toBeInTheDocument()
  })

  it('moves a photo earlier, sending the new order', async () => {
    const { fake } = exerciseServer([photo(11), photo(12)])
    renderRoutes(routes, '/exercises/7/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Move photo 2 earlier' }))

    await waitFor(() => {
      const call = fake.mock.calls.find(([path, init]) => path === '/api/exercises/7/photos' && init?.method === 'PUT')
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({ ids: [12, 11] })
    })
    expect(screen.getByRole('button', { name: 'Move photo 1 earlier' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move photo 2 later' })).toBeDisabled()
  })

  it('removes a photo after asking', async () => {
    const { state, fake } = exerciseServer([photo(11)])
    renderRoutes(routes, '/exercises/7/edit')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Remove photo 1' }))
    const dialog = await screen.findByRole('alertdialog')
    // The server forgets the photo, as the DELETE does (answered 204 by
    // fakeApi, which has no entry for it)
    state.photos = []
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(fake.mock.calls.some(([path, init]) => path === '/api/exercises/7/photos/11' && init?.method === 'DELETE')).toBe(true))
    await waitFor(() => expect(screen.queryByText('Cover')).not.toBeInTheDocument())
  })

  it('hides Add photos once there are five', async () => {
    exerciseServer([photo(1), photo(2), photo(3), photo(4), photo(5)])
    renderRoutes(routes, '/exercises/7/edit')

    expect(await screen.findByText('Photo 5')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Add photos/)).not.toBeInTheDocument()
  })
})

describe('Duplicate as mine', () => {
  it('copies a public exercise and opens the copy\'s editor', async () => {
    // A public exercise 12, its copy 99, and the copy's page
    const fake = fakeApi({
      ...fixedLists,
      'GET /api/exercises/12': ok(testExercise({ id: 12, is_mine: false })),
      'POST /api/exercises/12/duplicate': { status: 201, body: { data: testExercise({ id: 99, is_mine: true }) } },
      'GET /api/exercises/99': ok(testExercise({ id: 99, is_mine: true })),
    })
    const { router } = renderRoutes(routes, '/exercises/12')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Duplicate as mine' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/exercises/99/edit'))
    expect(fake.mock.calls.some(([path, init]) => path === '/api/exercises/12/duplicate' && init?.method === 'POST')).toBe(true)
  })

  it('is not offered on my own exercise', async () => {
    fakeApi({ ...fixedLists, 'GET /api/exercises/7': ok(testExercise({ id: 7, is_mine: true })) })
    renderRoutes(routes, '/exercises/7')

    expect(await screen.findByRole('link', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Duplicate as mine' })).not.toBeInTheDocument()
  })
})
