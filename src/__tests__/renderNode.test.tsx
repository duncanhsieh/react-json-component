import { render, screen } from '@testing-library/react'

import { renderNode } from '@/lib/renderNode'
import type { Bindings, TemplateNode } from '@/lib/types'

const bindings: Bindings = {
  props: { name: 'World' },
  state: { count: 2 },
  contexts: {},
  isPending: false,
  click: vi.fn(),
  children: <span data-testid="slot-child">slot value</span>,
}

describe('renderNode', () => {
  it('renders primitive text node', () => {
    render(<>{renderNode('Hello {{props.name}}', bindings, {})}</>)
    expect(screen.getByText('Hello World')).toBeInTheDocument()
  })

  it('renders html element', () => {
    const node: TemplateNode = {
      type: 'p',
      children: ['Count: {{state.count}}'],
    }

    render(<>{renderNode(node, bindings, {})}</>)
    expect(screen.getByText('Count: 2')).toBeInTheDocument()
  })

  it('renders custom mapped component', () => {
    const Badge = ({ label }: { label: string }) => <span>{label}</span>
    const node: TemplateNode = {
      type: 'Badge',
      props: { label: '{{props.name}}' },
    }

    render(<>{renderNode(node, bindings, { Badge })}</>)
    expect(screen.getByText('World')).toBeInTheDocument()
  })

  it('renders slot node', () => {
    const node: TemplateNode = { type: 'slot', name: 'children' }

    render(<>{renderNode(node, bindings, {})}</>)
    expect(screen.getByTestId('slot-child')).toBeInTheDocument()
  })

  it('warns and returns null when node type is missing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    render(<>{renderNode({ children: ['x'] }, bindings, {})}</>)
    expect(warnSpy).toHaveBeenCalled()

    warnSpy.mockRestore()
  })

  it('supports $if conditional rendering', () => {
    const conditionalNode: TemplateNode = {
      type: 'p',
      $if: '{{state.show}}',
      children: ['Visible only when show is true'],
    }

    render(<>{renderNode(conditionalNode, { ...bindings, state: { ...bindings.state, show: true } }, {})}</>)
    expect(screen.getByText('Visible only when show is true')).toBeInTheDocument()
  })

  it('supports $each list rendering with $as alias', () => {
    const loopNode: TemplateNode = {
      type: 'li',
      $each: '{{state.items}}',
      $as: 'item',
      $key: '{{item.id}}',
      children: ['{{item.name}}'],
    }

    render(
      <ul>
        {renderNode(
          loopNode,
          {
            ...bindings,
            state: {
              ...bindings.state,
              items: [
                { id: 1, name: 'Apple' },
                { id: 2, name: 'Banana' },
              ],
            },
          },
          {}
        )}
      </ul>
    )

    expect(screen.getByText('Apple')).toBeInTheDocument()
    expect(screen.getByText('Banana')).toBeInTheDocument()
  })
})
