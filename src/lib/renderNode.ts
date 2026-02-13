import React from 'react'

import { resolveBinding } from './resolveBinding'
import type { Bindings, TemplateChild } from './types'

const isPrimitive = (node: TemplateChild): node is string | number | boolean | null => {
  return node == null || typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean'
}

export const renderNode = (
  node: TemplateChild | undefined,
  bindings: Bindings,
  components: Record<string, React.ElementType>
): React.ReactNode => {
  if (node == null) {
    return null
  }

  if (isPrimitive(node)) {
    return resolveBinding(node, bindings) as React.ReactNode
  }

  if (node.$each) {
    const collection = resolveBinding(node.$each, bindings)
    if (!Array.isArray(collection)) {
      console.warn(`Loop binding \`${node.$each}\` is not an array and will be ignored.`)
      return null
    }

    const alias = node.$as ?? 'item'
    const loopNode = {
      ...node,
      $each: undefined,
      $key: undefined,
      $as: undefined,
    }

    return collection.map((item, index) => {
      const scopedBindings: Bindings = {
        ...bindings,
        [alias]: item,
        $index: index,
      }

      const renderedNode = renderNode(loopNode, scopedBindings, components)
      const resolvedKey = node.$key ? resolveBinding(node.$key, scopedBindings) : index
      const loopKey = typeof resolvedKey === 'string' || typeof resolvedKey === 'number' ? resolvedKey : index

      if (React.isValidElement(renderedNode)) {
        return React.cloneElement(renderedNode, { key: renderedNode.key ?? loopKey })
      }

      return React.createElement(React.Fragment, { key: loopKey }, renderedNode)
    })
  }

  if (node.$if) {
    const visible = resolveBinding(node.$if, bindings)
    if (!visible) {
      return null
    }
  }

  if (node.type === 'slot' && node.name === 'children') {
    return bindings.children ?? null
  }

  if (!node.type) {
    console.warn('Template node missing `type`:', node)
    return null
  }

  const Component = components[node.type] ?? node.type
  const resolvedProps: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(node.props ?? {})) {
    const resolvedValue = resolveBinding(value, bindings)
    if (key.startsWith('on') && typeof resolvedValue !== 'function') {
      console.warn(`Event binding \`${key}\` is not a function and will be ignored.`)
      continue
    }

    resolvedProps[key] = resolvedValue
  }

  const children = (node.children ?? [])
    .map((child, index) => {
      const childNode = renderNode(child, bindings, components)
      if (React.isValidElement(childNode)) {
        return React.cloneElement(childNode, { key: childNode.key ?? index })
      }
      return childNode
    })
    .filter((child) => child !== undefined)

  return React.createElement(Component as React.ElementType, resolvedProps, ...children)
}
