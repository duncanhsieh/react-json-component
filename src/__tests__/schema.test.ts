import { validateJsonComponentOptions, validateTemplateNode } from '@/lib/schema'

describe('schema validation', () => {
  it('accepts template using $if/$each/$key/$as directives', () => {
    const result = validateTemplateNode({
      type: 'li',
      $if: '{{state.show}}',
      $each: '{{state.items}}',
      $as: 'item',
      $key: '{{item.id}}',
      children: ['{{item.name}}'],
    })

    expect(result.success).toBe(true)
  })

  it('rejects invalid $as variable name', () => {
    const result = validateTemplateNode({
      type: 'li',
      $each: '{{state.items}}',
      $as: 'item-name',
    })

    expect(result.success).toBe(false)
  })

  it('rejects invalid actions shape in options', () => {
    const result = validateJsonComponentOptions({
      actions: {
        onMount: 123,
      },
    })

    expect(result.success).toBe(false)
  })

  it('accepts function actions in options', () => {
    const result = validateJsonComponentOptions({
      actions: {
        onMount: () => undefined,
      },
    })

    expect(result.success).toBe(true)
  })
})
