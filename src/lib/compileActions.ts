import type { ActionInput, CompiledAction } from './types'

const AsyncFunction = Object.getPrototypeOf(async function x() {}).constructor as new (
  ...args: string[]
) => (...args: unknown[]) => Promise<unknown>

const noopAction: CompiledAction = async () => undefined

export const compileActions = (actions: Record<string, ActionInput>): Record<string, CompiledAction> => {
  const compiled: Record<string, CompiledAction> = {}

  for (const [key, source] of Object.entries(actions)) {
    if (typeof source === 'function') {
      compiled[key] = async (state, setState, props, contexts, startTransition) =>
        source({ state, setState, props, contexts, startTransition })
      continue
    }

    try {
      const fn = new AsyncFunction('state', 'setState', 'props', 'contexts', 'startTransition', source)
      compiled[key] = fn as CompiledAction
    } catch (error) {
      console.error(`Compile action [${key}] failed`, error)
      compiled[key] = noopAction
    }
  }

  return compiled
}
