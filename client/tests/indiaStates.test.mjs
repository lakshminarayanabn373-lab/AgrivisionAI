import test from 'node:test'
import assert from 'node:assert/strict'
import { indianStatesAndUnionTerritories } from '../src/services/indiaStates.ts'

test('the market state dropdown master list contains all 28 states and 8 UTs', () => {
  assert.equal(indianStatesAndUnionTerritories.length, 36)
  assert.equal(new Set(indianStatesAndUnionTerritories).size, 36)
  assert.ok(indianStatesAndUnionTerritories.includes('Kerala'))
  assert.ok(indianStatesAndUnionTerritories.includes('Andaman and Nicobar Islands'))
  assert.ok(indianStatesAndUnionTerritories.includes('Puducherry'))
})
