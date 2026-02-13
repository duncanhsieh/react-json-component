import get from 'lodash-es/get'

import type { Bindings } from './types'

const BINDING_PATTERN = /{{\s*([^}]+?)\s*}}/g
const EXACT_BINDING_PATTERN = /^{{\s*([^}]+?)\s*}}$/

export const resolveBinding = (value: unknown, bindings: Bindings): unknown => {
  if (typeof value !== 'string') {
    return value
  }

  const exactMatch = value.match(EXACT_BINDING_PATTERN)
  if (exactMatch) {
    return get(bindings, exactMatch[1]) ?? ''
  }

  return value.replace(BINDING_PATTERN, (_, path: string) => {
    const resolved = get(bindings, path)
    return resolved == null ? '' : String(resolved)
  })
}
