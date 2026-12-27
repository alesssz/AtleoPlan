/**
 * Production's Content-Security-Policy (docker/caddy/Caddyfile) allows
 * index.html's inline theme script by its hash: changed without the hash, the
 * script is blocked there and only there, and a light-theme user sees a dark
 * flash at every start.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

describe('the production CSP', () => {
  it('allows index.html\'s inline script by its current hash', () => {
    const inline = [...read('frontend/index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1])

    assert.equal(inline.length, 1)
    const hash = createHash('sha256').update(inline[0]).digest('base64')
    assert.ok(read('docker/caddy/Caddyfile').includes(`'sha256-${hash}'`), `the Caddyfile lacks 'sha256-${hash}'`)
  })
})
