import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { ErrorBoundary } from './ErrorBoundary'
import { renderNode } from './renderNode'
import { validateNextJsonComponentOptions, validateTemplateNode } from './schema'
import type { Bindings, NextJsonComponentOptions, TemplateNode } from './types'

export const NextJsonComponent = (templateJson: TemplateNode, options: NextJsonComponentOptions = {}) => {
  const templateValidation = validateTemplateNode(templateJson)
  const optionsValidation = validateNextJsonComponentOptions(options)

  if (!templateValidation.success) {
    console.error('NextJsonComponent template validation failed:', templateValidation.error.flatten())
  }

  if (!optionsValidation.success) {
    console.error('NextJsonComponent options validation failed:', optionsValidation.error.flatten())
  }

  const validatedTemplate = templateValidation.success ? templateValidation.data : null
  const validatedOptions = optionsValidation.success ? optionsValidation.data : {}
  const { components = {} } = validatedOptions

  return React.memo(function NextJsonGeneratedComponent(props: Record<string, unknown>) {
    const { children, ...restProps } = props

    const bindings: Bindings = {
      state: {},
      props: restProps,
      contexts: {},
      isPending: false,
      children: children as React.ReactNode,
    }

    return (
      <ErrorBoundary fallback={<div>組件渲染錯誤</div>}>
        {validatedTemplate ? renderNode(validatedTemplate, bindings, components) : <div>Template schema 驗證失敗</div>}
      </ErrorBoundary>
    )
  })
}

export const renderNextJsonComponentToHtml = (
  templateJson: TemplateNode,
  props: Record<string, unknown> = {},
  options: NextJsonComponentOptions = {}
) => {
  const Component = NextJsonComponent(templateJson, options)

  try {
    return renderToStaticMarkup(<Component {...props} />)
  } catch (error) {
    console.error('NextJsonComponent HTML render error:', error)
    return '<div>組件渲染錯誤</div>'
  }
}
