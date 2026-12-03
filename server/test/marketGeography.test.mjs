import test from 'node:test'
import assert from 'node:assert/strict'
import { findIndianStateName, INDIAN_STATES_AND_UTS, mapMarketRecord, toDisplayStateName, toMandiStateName } from '../src/services/marketPrices.ts'
import { indianStatesAndUnionTerritories } from '../../client/src/services/indiaStates.ts'

test('master geography contains all 28 states and 8 union territories', () => {
  assert.equal(INDIAN_STATES_AND_UTS.length, 36)
  assert.deepEqual(INDIAN_STATES_AND_UTS, indianStatesAndUnionTerritories)
  assert.equal(new Set(INDIAN_STATES_AND_UTS).size, 36)
  assert.equal(INDIAN_STATES_AND_UTS.filter(name => !['Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'].includes(name)).length, 28)
})

test('maps state names between the UI and AGMARKNET labels', () => {
  assert.equal(toMandiStateName('Kerala'), 'Keralam')
  assert.equal(toDisplayStateName('Keralam'), 'Kerala')
  assert.equal(toMandiStateName('Andaman and Nicobar Islands'), 'Andaman and Nicobar')
  assert.equal(findIndianStateName('Andaman and Nicobar'), 'Andaman and Nicobar Islands')
})

test('market price rows display the canonical Indian state name', () => {
  const row = { State: 'Keralam', District: 'Ernakulam', Market: 'Kochi', Commodity: 'Coconut', Min_Price: '10', Max_Price: '20', Modal_Price: '15' }
  assert.equal(mapMarketRecord(row)?.state, 'Kerala')
})
