import { parseExpression } from '@babel/parser'

import type { TemplateChild, TemplateNode } from './types'

const INTERPOLATION_PATTERN = /{{\s*([^}]+?)\s*}}/g
const INTERPOLATION_DETECT_PATTERN = /{{\s*([^}]+?)\s*}}/
const EXACT_INTERPOLATION_PATTERN = /^{{\s*([^}]+?)\s*}}$/

const rewriteInterpolationExpression = (value: string, replacer: (expression: string) => string): string => {
  return value.replace(INTERPOLATION_PATTERN, (_, expression: string) => `{{${replacer(expression.trim())}}}`)
}

const bindingToExpression = (value?: string): string | null => {
  if (!value) return null
  const match = value.match(EXACT_INTERPOLATION_PATTERN)
  return match ? match[1] : null
}

const toComponentName = (nameNode: any): string => {
  if (!nameNode) return 'div'

  if (nameNode.type === 'JSXIdentifier') {
    return nameNode.name
  }

  if (nameNode.type === 'JSXMemberExpression') {
    return `${toComponentName(nameNode.object)}.${toComponentName(nameNode.property)}`
  }

  if (nameNode.type === 'JSXNamespacedName') {
    return `${nameNode.namespace.name}:${nameNode.name.name}`
  }

  return 'div'
}

const expressionSource = (expression: any, source: string): string => {
  if (!expression || expression.start == null || expression.end == null) {
    return ''
  }

  return source.slice(expression.start, expression.end).trim()
}

const asBinding = (expression: any, source: string): string => {
  const raw = expressionSource(expression, source)
  return raw ? `{{${raw}}}` : ''
}

const jsxFragmentToJson = (fragment: any, source: string): TemplateNode => {
  const children = (fragment.children ?? [])
    .map((child: any) => jsxChildToJson(child, source))
    .filter((child: TemplateChild | null): child is TemplateChild => child !== null)

  return {
    type: 'React.Fragment',
    ...(children.length > 0 ? { children } : {}),
  }
}

const expressionToValue = (expression: any, source: string): unknown => {
  if (!expression) return ''

  if (expression.type === 'StringLiteral' || expression.type === 'NumericLiteral' || expression.type === 'BooleanLiteral') {
    return expression.value
  }

  if (expression.type === 'NullLiteral') {
    return null
  }

  const raw = expressionSource(expression, source)
  return raw ? `{{${raw}}}` : ''
}

const attributeValueToJson = (attribute: any, source: string): unknown => {
  if (!attribute.value) {
    return true
  }

  if (attribute.value.type === 'StringLiteral') {
    return attribute.value.value
  }

  if (attribute.value.type === 'JSXExpressionContainer') {
    return expressionToValue(attribute.value.expression, source)
  }

  return true
}

const jsxChildToJson = (child: any, source: string): TemplateChild | null => {
  if (child.type === 'JSXText') {
    const value = child.value.replace(/\s+/g, ' ').trim()
    return value ? value : null
  }

  if (child.type === 'JSXElement') {
    return jsxElementToJson(child, source)
  }

  if (child.type === 'JSXFragment') {
    return jsxFragmentToJson(child, source)
  }

  if (child.type === 'JSXExpressionContainer') {
    const expression = child.expression

    if (expression.type === 'JSXEmptyExpression') {
      return null
    }

    if (expression.type === 'Identifier' && expression.name === 'children') {
      return {
        type: 'slot',
        name: 'children',
      }
    }

    if (expression.type === 'LogicalExpression' && expression.operator === '&&' && expression.right.type === 'JSXElement') {
      const conditionalNode = jsxElementToJson(expression.right, source)
      conditionalNode.$if = asBinding(expression.left, source)
      return conditionalNode
    }

    if (expression.type === 'CallExpression') {
      const loopNode = callExpressionToLoopNode(expression, source)
      if (loopNode) {
        return loopNode
      }
    }

    return expressionToValue(expression, source) as TemplateChild
  }

  return null
}

const unwrapLoopReturnNode = (node: TemplateNode): { node: TemplateNode; keyBinding?: string } => {
  if (node.type !== 'React.Fragment') {
    return { node }
  }

  const fragmentKey = typeof node.props?.key === 'string' ? node.props.key : undefined
  const objectChildren = (node.children ?? []).filter((child): child is TemplateNode => typeof child === 'object' && child !== null)
  if (objectChildren.length !== 1) {
    return { node, keyBinding: fragmentKey }
  }

  return { node: objectChildren[0], keyBinding: fragmentKey }
}

const remapIndexAliasInNode = (node: TemplateNode, indexAlias: string): TemplateNode => {
  const aliasPattern = new RegExp(`\\b${indexAlias}\\b`, 'g')

  const rewriteValue = (value: unknown): unknown => {
    if (typeof value !== 'string') return value
    if (!INTERPOLATION_DETECT_PATTERN.test(value)) return value
    return rewriteInterpolationExpression(value, (expression) => expression.replace(aliasPattern, '$index'))
  }

  const remapChild = (child: TemplateChild): TemplateChild => {
    if (typeof child === 'string') {
      return rewriteValue(child) as string
    }

    if (typeof child === 'number' || typeof child === 'boolean' || child === null) {
      return child
    }

    return remapIndexAliasInNode(child, indexAlias)
  }

  const nextProps = node.props ? Object.fromEntries(Object.entries(node.props).map(([key, value]) => [key, rewriteValue(value)])) : undefined

  return {
    ...node,
    ...(nextProps ? { props: nextProps } : {}),
    ...(node.children ? { children: node.children.map((child) => remapChild(child)) } : {}),
    ...(node.$if ? { $if: rewriteValue(node.$if) as string } : {}),
    ...(node.$each ? { $each: rewriteValue(node.$each) as string } : {}),
    ...(node.$key ? { $key: rewriteValue(node.$key) as string } : {}),
  }
}

const callExpressionToLoopNode = (expression: any, source: string): TemplateNode | null => {
  if (expression.type !== 'CallExpression') {
    return null
  }

  const callee = expression.callee
  if (
    callee?.type !== 'MemberExpression' ||
    callee.property?.type !== 'Identifier' ||
    callee.property.name !== 'map' ||
    !expression.arguments?.length
  ) {
    return null
  }

  const iteratee = expression.arguments[0]
  if (iteratee?.type !== 'ArrowFunctionExpression' && iteratee?.type !== 'FunctionExpression') {
    return null
  }

  const itemParam = iteratee.params?.[0]
  if (!itemParam || itemParam.type !== 'Identifier') {
    return null
  }

  const indexParam = iteratee.params?.[1]
  const indexAlias = indexParam?.type === 'Identifier' ? indexParam.name : null

  const bodyExpression =
    iteratee.body?.type === 'BlockStatement'
      ? iteratee.body.body.find((statement: any) => statement.type === 'ReturnStatement')?.argument
      : iteratee.body

  if (!bodyExpression || (bodyExpression.type !== 'JSXElement' && bodyExpression.type !== 'JSXFragment')) {
    return null
  }

  const returnedNode =
    bodyExpression.type === 'JSXFragment' ? jsxFragmentToJson(bodyExpression, source) : jsxElementToJson(bodyExpression, source)
  const { node, keyBinding } = unwrapLoopReturnNode(returnedNode)

  node.$each = asBinding(callee.object, source)
  node.$as = itemParam.name
  const keyFromNode = typeof node.props?.key === 'string' ? node.props.key : undefined
  const resolvedKeyBinding = keyBinding ?? keyFromNode
  if (resolvedKeyBinding) {
    node.$key = resolvedKeyBinding
  }

  if (node.props && 'key' in node.props) {
    delete node.props.key
    if (Object.keys(node.props).length === 0) {
      delete node.props
    }
  }

  if (indexAlias) {
    return remapIndexAliasInNode(node, indexAlias)
  }

  return node
}

const expressionToNode = (expression: any, source: string): TemplateNode | null => {
  if (expression.type === 'JSXElement') {
    return jsxElementToJson(expression, source)
  }

  if (expression.type === 'JSXFragment') {
    return jsxFragmentToJson(expression, source)
  }

  if (expression.type === 'LogicalExpression' && expression.operator === '&&' && expression.right.type === 'JSXElement') {
    const node = jsxElementToJson(expression.right, source)
    node.$if = asBinding(expression.left, source)
    return node
  }

  if (expression.type === 'CallExpression') {
    return callExpressionToLoopNode(expression, source)
  }

  return null
}

const jsxElementToJson = (element: any, source: string): TemplateNode => {
  const type = toComponentName(element.openingElement.name)
  const props: Record<string, unknown> = {}

  for (const attribute of element.openingElement.attributes ?? []) {
    if (attribute.type === 'JSXSpreadAttribute') {
      continue
    }

    props[attribute.name.name] = attributeValueToJson(attribute, source)
  }

  const children = (element.children ?? [])
    .map((child: any) => jsxChildToJson(child, source))
    .filter((child: TemplateChild | null): child is TemplateChild => child !== null)

  const node: TemplateNode = { type }
  if (Object.keys(props).length > 0) {
    node.props = props
  }
  if (children.length > 0) {
    node.children = children
  }

  return node
}

const interpolationToExpression = (value: string): string => {
  const exact = value.match(EXACT_INTERPOLATION_PATTERN)
  if (exact) {
    return `{${exact[1]}}`
  }

  if (!INTERPOLATION_DETECT_PATTERN.test(value)) {
    return value
  }

  INTERPOLATION_PATTERN.lastIndex = 0
  const template = value.replace(INTERPOLATION_PATTERN, '${$1}')
  return `{\`${template}\`}`
}

const propToJsx = (key: string, value: unknown): string => {
  if (value === true) {
    return key
  }

  if (typeof value === 'string') {
    if (EXACT_INTERPOLATION_PATTERN.test(value) || INTERPOLATION_DETECT_PATTERN.test(value)) {
      INTERPOLATION_PATTERN.lastIndex = 0
      return `${key}=${interpolationToExpression(value)}`
    }

    return `${key}=${JSON.stringify(value)}`
  }

  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null ||
    Array.isArray(value) ||
    (typeof value === 'object' && value !== null)
  ) {
    return `${key}={${JSON.stringify(value)}}`
  }

  return `${key}={undefined}`
}

const childToJsx = (child: TemplateChild): string => {
  if (child === null) return '{null}'

  if (typeof child === 'string') {
    return interpolationToExpression(child)
  }

  if (typeof child === 'number' || typeof child === 'boolean') {
    return `{${String(child)}}`
  }

  if (child.type === 'slot') {
    const slotName = child.name ?? 'children'
    return `{${slotName}}`
  }

  return nodeToJsx(child)
}

const nodeToJsx = (node: TemplateNode): string => {
  if (node.$each) {
    const eachSource = bindingToExpression(node.$each) ?? '[]'
    const eachAs = node.$as ?? 'item'
    const keyExpr = bindingToExpression(node.$key) ?? '$index'
    const loopNode: TemplateNode = {
      ...node,
      $each: undefined,
      $key: undefined,
      $as: undefined,
    }
    const loopBody = nodeToJsx(loopNode)
    return `{(${eachSource} ?? []).map((${eachAs}, $index) => (<React.Fragment key={${keyExpr}}>${loopBody}</React.Fragment>))}`
  }

  const type = node.type ?? 'div'
  const propsEntries = Object.entries(node.props ?? {})
  const propsString = propsEntries.length > 0 ? ` ${propsEntries.map(([key, value]) => propToJsx(key, value)).join(' ')}` : ''

  const children = node.children ?? []
  if (children.length === 0) {
    const selfClosing = `<${type}${propsString} />`
    const conditionExpr = bindingToExpression(node.$if)
    return conditionExpr ? `{${conditionExpr} && ${selfClosing}}` : selfClosing
  }

  const childrenString = children.map((child) => childToJsx(child)).join('')
  const elementJsx = `<${type}${propsString}>${childrenString}</${type}>`
  const conditionExpr = bindingToExpression(node.$if)
  return conditionExpr ? `{${conditionExpr} && ${elementJsx}}` : elementJsx
}

export const jsxToJson = (jsx: string): TemplateNode => {
  const raw = jsx.trim()
  const normalized = raw.startsWith('{') && raw.endsWith('}') ? raw.slice(1, -1).trim() : raw

  const expression = parseExpression(normalized, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
  }) as any

  const node = expressionToNode(expression, normalized)
  if (!node) {
    throw new Error('Only JSXElement/JSXFragment, logical &&, and .map JSX expressions are supported')
  }

  return node
}

export const jsonToJsx = (node: TemplateNode): string => {
  return nodeToJsx(node)
}
