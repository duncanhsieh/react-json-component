import type React from 'react'

export type PrimitiveNode = string | number | boolean | null

export type TemplateChild = PrimitiveNode | TemplateNode

export interface TemplateNode {
  type?: string
  name?: string
  props?: Record<string, unknown>
  children?: TemplateChild[]
  $if?: string
  $each?: string
  $key?: string
  $as?: string
}

export interface TemplateJson {
  id: string
  template: TemplateNode
  initialState?: Record<string, unknown>
  actions?: Record<string, ActionInput>
}

export type StateShape = Record<string, unknown>

export type SetStateUpdate = StateShape | ((draft: StateShape) => StateShape | void)

export interface ActionScope {
  state: StateShape
  setState: (update: SetStateUpdate) => void
  props: Record<string, unknown>
  contexts: Record<string, unknown>
  startTransition?: (callback: () => void) => void
}

export type ActionHandler = (scope: ActionScope) => unknown | Promise<unknown>

export type ActionInput = string | ActionHandler

export type CompiledAction = (
  state: StateShape,
  setState: (update: SetStateUpdate) => void,
  props: Record<string, unknown>,
  contexts: Record<string, unknown>,
  startTransition?: (callback: () => void) => void
) => Promise<unknown>

export interface JsonComponentOptions {
  initialState?: Record<string, unknown>
  actions?: Record<string, ActionInput>
  components?: Record<string, React.ElementType>
  contexts?: Record<string, React.Context<any>>
}

export interface NextJsonComponentOptions {
  components?: Record<string, React.ElementType>
}

export interface Bindings {
  state: Record<string, unknown>
  props: Record<string, unknown>
  contexts: Record<string, unknown>
  isPending: boolean
  children?: React.ReactNode
  [key: string]: unknown
}
