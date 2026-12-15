export const BUILDER_STORAGE_KEY = 'mother-mask:playground:v1'

type FieldValue = string | boolean

export interface BuilderState {
  version: 1
  fields: Record<string, FieldValue[]>
  preset: string
  details: boolean[]
  codeFormat: 'script' | 'html'
  mobileView: 'configure' | 'preview'
}

/** Ignore damaged or incompatible browser data without losing the working form. */
export function parseBuilderState(source: string | null): BuilderState | undefined {
  if (!source) return
  try {
    const state = JSON.parse(source)
    if (!state || state.version !== 1 || typeof state.preset !== 'string') return
    if (!state.fields || typeof state.fields !== 'object' || Array.isArray(state.fields)) return
    if (!Object.values(state.fields).every((values) => Array.isArray(values) && values.every((value) => typeof value === 'string' || typeof value === 'boolean'))) return
    if (!Array.isArray(state.fields.kind) || state.fields.kind.length !== 2 || state.fields.kind.filter((value: unknown) => value === true).length !== 1) return
    if (!Array.isArray(state.details) || !state.details.every((value: unknown) => typeof value === 'boolean')) return
    if (!['script', 'html'].includes(state.codeFormat) || !['configure', 'preview'].includes(state.mobileView)) return
    return state
  } catch {
    return
  }
}
