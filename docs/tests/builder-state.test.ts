import { expect, test } from 'bun:test'
import { parseBuilderState, type BuilderState } from '../src/lib/builder-state.ts'

const draft: BuilderState = {
  version: 1,
  fields: {
    kind: [true, false], mask: ['HH-HH'], maskExtra: ['HH-HHH'], decimalPlaces: [''], prefix: ['€ '],
    'token-key': ['H', ''], 'token-match': ['[a-f]', '['], 'token-characters': ['custom', 'custom'],
    'token-ignore-case': [true, false], 'token-unicode': [false, true], 'token-flags': ['', 's'],
    preview: ['AB-12'], framework: ['vue'], presetSearch: ['hex'], onChange: [false],
  },
  preset: 'custom', details: [false, true, false, true], codeFormat: 'script', mobileView: 'preview',
}

test('saved drafts preserve inactive fields, unfinished tokens, blanks, and UI choices', () => {
  expect(parseBuilderState(JSON.stringify(draft))).toEqual(draft)
})

test('damaged and incompatible browser state is ignored', () => {
  for (const value of [null, '', '{', 'null', '[]', '42', '{}']) expect(parseBuilderState(value)).toBeUndefined()
  for (const changes of [
    { version: 2 }, { preset: null }, { fields: [] }, { fields: { kind: [true, false], mask: [{}] } },
    { fields: { kind: [false, false] } }, { fields: { kind: [true, true] } },
    { details: [true, 'false'] }, { codeFormat: 'unknown' }, { mobileView: 'unknown' },
  ]) expect(parseBuilderState(JSON.stringify({ ...draft, ...changes }))).toBeUndefined()
})

test('empty preview and removed token rows survive without being replaced by samples', () => {
  const state = { ...draft, fields: { kind: [false, true], preview: [''], framework: ['vanilla'] }, codeFormat: 'html' }
  expect(parseBuilderState(JSON.stringify(state))).toEqual(state)
})
