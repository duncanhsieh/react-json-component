import { render, screen } from '@testing-library/react'

import { NextJsonComponent, renderNextJsonComponentToHtml } from '@/lib/NextJsonComponent'

describe('NextJsonComponent', () => {
  it('renders template with props bindings', () => {
    const View = NextJsonComponent({
      type: 'p',
      children: ['Hello {{props.name}}'],
    })

    render(<View name="Next SSR" />)
    expect(screen.getByText('Hello Next SSR')).toBeInTheDocument()
  })

  it('renders slot children', () => {
    const View = NextJsonComponent({
      type: 'section',
      children: [{ type: 'slot', name: 'children' }],
    })

    render(
      <View>
        <span>Slot Child</span>
      </View>
    )

    expect(screen.getByText('Slot Child')).toBeInTheDocument()
  })

  it('supports custom components mapping', () => {
    const Badge = ({ label }: { label: string }) => <strong>{label}</strong>
    const View = NextJsonComponent(
      {
        type: 'Badge',
        props: { label: '{{props.title}}' },
      },
      {
        components: { Badge },
      }
    )

    render(<View title="Mapped" />)
    expect(screen.getByText('Mapped')).toBeInTheDocument()
  })

  it('rejects options with actions/contexts in strict SSR mode', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const View = NextJsonComponent(
      {
        type: 'p',
        children: ['Strict mode'],
      },
      {
        actions: {
          onMount: "console.log('x')",
        },
      } as any
    )

    render(<View />)

    expect(screen.getByText('Strict mode')).toBeInTheDocument()
    expect(consoleSpy).toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it('renders HTML string directly', () => {
    const html = renderNextJsonComponentToHtml(
      {
        type: 'div',
        props: { className: 'card' },
        children: ['Hello {{props.name}}'],
      },
      { name: 'SSR' }
    )

    expect(html).toBe('<div class="card">Hello SSR</div>')
  })

  it('renders HTML string with mapped custom component', () => {
    const Badge = ({ label }: { label: string }) => <span>{label}</span>

    const html = renderNextJsonComponentToHtml(
      {
        type: 'Badge',
        props: { label: '{{props.title}}' },
      },
      { title: 'Mapped HTML' },
      {
        components: { Badge },
      }
    )

    expect(html).toBe('<span>Mapped HTML</span>')
  })
})
