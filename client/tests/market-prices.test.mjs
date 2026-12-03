import test from 'node:test'
import assert from 'node:assert/strict'
import { marketErrorMessage } from '../src/services/marketPrices.ts'

test('shows a safe backend market error', () => {
  assert.equal(marketErrorMessage({ response: { data: { message: 'API key is missing.' } } }), 'API key is missing.')
})

test('shows the message produced by the shared API client', () => {
  assert.equal(marketErrorMessage(new Error('The government API timed out.')), 'The government API timed out.')
})

test('uses a friendly fallback for unknown errors', () => {
  assert.equal(marketErrorMessage({}), 'Market data is temporarily unavailable. Please try again.')
})
