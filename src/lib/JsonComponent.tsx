import React, { use, useEffect, useMemo, useRef, useTransition } from 'react'
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import { compileActions } from './compileActions'
import { ErrorBoundary } from './ErrorBoundary'
import { renderNode } from './renderNode'
import { validateJsonComponentOptions, validateTemplateNode } from './schema'
import type { Bindings, JsonComponentOptions, SetStateUpdate, TemplateNode } from './types'

type StoreState = Record<string, unknown> & {
  setState: (update: SetStateUpdate) => void
}

export const JsonComponent = (templateJson: TemplateNode, options: JsonComponentOptions = {}) => {
  const templateValidation = validateTemplateNode(templateJson)
  const optionsValidation = validateJsonComponentOptions(options)

  if (!templateValidation.success) {
    console.error('JsonComponent template validation failed:', templateValidation.error.flatten())
  }

  if (!optionsValidation.success) {
    console.error('JsonComponent options validation failed:', optionsValidation.error.flatten())
  }

  const validatedTemplate = templateValidation.success ? templateValidation.data : null
  const validatedOptions = optionsValidation.success ? optionsValidation.data : {}

  const { initialState = {}, actions = {}, components = {}, contexts = {} } = validatedOptions
  const compiledActions = compileActions(actions)

  return React.memo(function JsonGeneratedComponent(props: Record<string, unknown>) {
    const { children, ...restProps } = props
    const [isPending, startTransition] = useTransition()
    const onMountCleanupRef = useRef<null | (() => void)>(null)

    const contextValues: Record<string, unknown> = {}
    for (const [key, contextObject] of Object.entries(contexts)) {
      contextValues[key] = use(contextObject)
    }

    const useStore = useMemo(
      () =>
        create<StoreState>()(
          immer((set) => ({
            ...initialState,
            setState: (update) =>
              set((draft) => {
                const patch = typeof update === 'function' ? update(draft as Record<string, unknown>) : update
                if (patch && typeof patch === 'object') {
                  Object.assign(draft as Record<string, unknown>, patch)
                }
              }),
          }))
        ),
      []
    )

    const state = useStore()

    const boundActions = useMemo(() => {
      const bound: Record<string, () => Promise<unknown>> = {}
      for (const [key, action] of Object.entries(compiledActions)) {
        bound[key] = () => action(state, state.setState, restProps, contextValues, startTransition)
      }
      return bound
    }, [compiledActions, contextValues, restProps, startTransition, state])

    useEffect(() => {
      let isUnmounted = false
      let onMountResult: Promise<unknown> | undefined

      if (boundActions.onMount) {
        onMountResult = boundActions.onMount()
        void onMountResult
          .then((cleanup) => {
            if (typeof cleanup === 'function' && isUnmounted) {
              cleanup()
              return
            }

            if (typeof cleanup === 'function') {
              onMountCleanupRef.current = cleanup as () => void
            }
          })
          .catch((error) => {
            console.error('JsonComponent onMount failed:', error)
          })
      }

      return () => {
        isUnmounted = true

        if (onMountCleanupRef.current) {
          onMountCleanupRef.current()
          onMountCleanupRef.current = null
          return
        }

        if (onMountResult) {
          void onMountResult
            .then((cleanup) => {
              if (typeof cleanup === 'function') {
                cleanup()
              }
            })
            .catch((error) => {
              console.error('JsonComponent onMount cleanup failed:', error)
            })
        }
      }
    }, [boundActions])

    const bindings: Bindings = {
      state,
      props: restProps,
      contexts: contextValues,
      isPending,
      children: children as React.ReactNode,
      ...boundActions,
    }

    return (
      <ErrorBoundary fallback={<div>組件渲染錯誤</div>}>
        {validatedTemplate ? renderNode(validatedTemplate, bindings, components) : <div>Template schema 驗證失敗</div>}
      </ErrorBoundary>
    )
  })
}
