// Run with Node 22.18 or later. Feed broken observations to the same assertions as the browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkInteraction } from '../templates/react/tests/components/checks.ts'

test('focus must enter a surface and return to the opener', () => {
  const valid = { kind: 'focus', inside: true, restored: true }
  checkInteraction(valid)
  for (const key of ['inside', 'restored']) {
    assert.throws(() => checkInteraction({ ...valid, [key]: false }), /Focus/)
  }
})

test('one activation cannot issue a second command or disappear', () => {
  checkInteraction({ kind: 'command', receipts: 1 })
  for (const receipts of [0, 2]) {
    assert.throws(() => checkInteraction({ kind: 'command', receipts }), /one command/)
  }
})

test('an unapproved edit cannot own a result and an approved edit must have exactly one', () => {
  for (const status of ['pending', 'approved']) {
    const valid = { kind: 'approval', status, expected: status, results: status === 'approved' ? 1 : 0 }
    checkInteraction(valid)
    for (const broken of [{ status: 'denied' }, { results: 1 - valid.results }, { results: 2 }]) {
      assert.throws(() => checkInteraction({ ...valid, ...broken }), /Inconsistent/)
    }
  }
})
