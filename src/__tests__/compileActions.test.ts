import { compileActions } from '@/lib/compileActions'
import type { SetStateUpdate } from '@/lib/types'

describe('compileActions', () => {
  const mergeUpdate = (localState: Record<string, unknown>, update: SetStateUpdate) => {
    const patch = typeof update === 'function' ? update(localState) : update
    return patch && typeof patch === 'object' ? { ...localState, ...patch } : localState
  }

  it('runs sync action and updates state', async () => {
    const compiled = compileActions({ inc: 'setState({ count: Number(state.count || 0) + 1 })' })
    let localState: Record<string, unknown> = { count: 1 }
    const setState = (update: SetStateUpdate) => {
      localState = mergeUpdate(localState, update)
    }

    await compiled.inc(localState, setState, {}, {})
    expect(localState.count).toBe(2)
  })

  it('runs async action', async () => {
    const compiled = compileActions({ load: "await Promise.resolve(); setState({ status: 'done' })" })
    let localState: Record<string, unknown> = { status: 'idle' }
    const setState = (update: SetStateUpdate) => {
      localState = mergeUpdate(localState, update)
    }

    await compiled.load(localState, setState, {}, {})
    expect(localState.status).toBe('done')
  })

  it('uses contexts argument', async () => {
    const compiled = compileActions({
      readCtx: "if (contexts.user?.name) { setState({ userName: contexts.user.name }) }",
    })
    let localState: Record<string, unknown> = {}
    const setState = (update: SetStateUpdate) => {
      localState = mergeUpdate(localState, update)
    }

    await compiled.readCtx(localState, setState, {}, { user: { name: 'Tom' } })
    expect(localState.userName).toBe('Tom')
  })

  it('returns noop action when compile fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const compiled = compileActions({ broken: 'const = invalid' })

    await expect(compiled.broken({}, () => undefined, {}, {})).resolves.toBeUndefined()
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })

  it('supports startTransition in action scope', async () => {
    const startTransition = vi.fn((callback: () => void) => callback())
    const compiled = compileActions({
      run: "if (typeof startTransition === 'function') { startTransition(() => setState({ status: 'transitioned' })) }",
    })

    let localState: Record<string, unknown> = { status: 'idle' }
    const setState = (update: SetStateUpdate) => {
      localState = mergeUpdate(localState, update)
    }

    await compiled.run(localState, setState, {}, {}, startTransition)

    expect(startTransition).toHaveBeenCalledTimes(1)
    expect(localState.status).toBe('transitioned')
  })

  it('supports immer-style draft mutation updater', async () => {
    const compiled = compileActions({
      draftInc: 'setState((draft) => { draft.count = Number(draft.count || 0) + 1 })',
    })

    let localState: Record<string, unknown> = { count: 1 }
    const setState = (update: SetStateUpdate) => {
      if (typeof update === 'function') {
        update(localState)
        return
      }

      localState = mergeUpdate(localState, update)
    }

    await compiled.draftInc(localState, setState, {}, {})
    expect(localState.count).toBe(2)
  })

  it('supports direct function action input', async () => {
    const startTransition = vi.fn((callback: () => void) => callback())
    const compiled = compileActions({
      fnInc: ({ state, setState, startTransition: transition }) => {
        transition?.(() => {
          setState({ count: Number(state.count || 0) + 1 })
        })
      },
    })

    let localState: Record<string, unknown> = { count: 3 }
    const setState = (update: SetStateUpdate) => {
      localState = mergeUpdate(localState, update)
    }

    await compiled.fnInc(localState, setState, {}, {}, startTransition)
    expect(localState.count).toBe(4)
    expect(startTransition).toHaveBeenCalledTimes(1)
  })
})
