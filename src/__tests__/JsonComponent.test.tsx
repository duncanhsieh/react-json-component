import { createContext } from 'react'
import { Tab } from '@headlessui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import { JsonComponent } from '@/lib/JsonComponent'
import type { TemplateNode } from '@/lib/types'

const counterTemplate: TemplateNode = {
  type: 'div',
  children: [
    { type: 'p', children: ['Count: {{state.count}}'] },
    { type: 'button', props: { onClick: '{{increment}}' }, children: ['+'] },
  ],
}

describe('JsonComponent integration', () => {
  it('renders and updates state by action click', async () => {
    const Counter = JsonComponent(counterTemplate, {
      initialState: { count: 0 },
      actions: {
        increment: 'setState({ count: Number(state.count || 0) + 1 })',
      },
    })

    render(<Counter />)

    expect(screen.getByText('Count: 0')).toBeInTheDocument()
    fireEvent.click(screen.getByText('+'))
    expect(await screen.findByText('Count: 1')).toBeInTheDocument()
  })

  it('reads context values from template', () => {
    const ThemeContext = createContext({ mode: 'light' })
    const ContextView = JsonComponent(
      {
        type: 'p',
        children: ['Mode: {{contexts.theme.mode}}'],
      },
      {
        contexts: {
          theme: ThemeContext,
        },
      }
    )

    render(
      <ThemeContext value={{ mode: 'dark' }}>
        <ContextView />
      </ThemeContext>
    )

    expect(screen.getByText('Mode: dark')).toBeInTheDocument()
  })

  it('supports async actions', async () => {
    const AsyncView = JsonComponent(
      {
        type: 'div',
        children: [
          { type: 'button', props: { onClick: '{{load}}' }, children: ['load'] },
          { type: 'p', children: ['{{state.status}}'] },
        ],
      },
      {
        initialState: { status: 'idle' },
        actions: {
          load: "await Promise.resolve(); setState({ status: 'done' })",
        },
      }
    )

    render(<AsyncView />)
    fireEvent.click(screen.getByText('load'))

    expect(await screen.findByText('done')).toBeInTheDocument()
  })

  it('supports function-form actions in options', async () => {
    const FnActionView = JsonComponent(
      {
        type: 'div',
        children: [
          { type: 'button', props: { onClick: '{{increment}}' }, children: ['inc'] },
          { type: 'p', children: ['Count: {{state.count}}'] },
        ],
      },
      {
        initialState: { count: 1 },
        actions: {
          increment: ({ state, setState }) => {
            setState({ count: Number(state.count || 0) + 1 })
          },
        },
      }
    )

    render(<FnActionView />)
    fireEvent.click(screen.getByText('inc'))

    expect(await screen.findByText('Count: 2')).toBeInTheDocument()
  })

  it('renders headlessui tabs via options.components', () => {
    const TabsView = JsonComponent(
      {
        type: 'Tab.Group',
        children: [
          {
            type: 'Tab.List',
            children: [
              { type: 'Tab', children: ['Overview'] },
              { type: 'Tab', children: ['Details'] },
            ],
          },
          {
            type: 'Tab.Panels',
            children: [
              { type: 'Tab.Panel', children: ['Overview panel'] },
              { type: 'Tab.Panel', children: ['Details panel'] },
            ],
          },
        ],
      },
      {
        components: {
          'Tab.Group': Tab.Group,
          'Tab.List': Tab.List,
          Tab,
          'Tab.Panels': Tab.Panels,
          'Tab.Panel': Tab.Panel,
        },
      }
    )

    render(<TabsView />)

    expect(screen.getByText('Overview panel')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Details' }))
    expect(screen.getByText('Details panel')).toBeInTheDocument()
  })

  it('triggers cleanup returned by onMount when switching tabs', async () => {
    const onCleanup = vi.fn()
    const Probe = JsonComponent(
      {
        type: 'div',
        children: ['Probe Content'],
      },
      {
        actions: {
          onMount: "return () => { if (typeof props.onCleanup === 'function') { props.onCleanup('cleanup') } }",
        },
      }
    )

    render(
      <Tab.Group>
        <Tab.List>
          <Tab>One</Tab>
          <Tab>Two</Tab>
        </Tab.List>
        <Tab.Panels>
          <Tab.Panel>
            <Probe onCleanup={onCleanup} />
          </Tab.Panel>
          <Tab.Panel>
            <div>Second Panel</div>
          </Tab.Panel>
        </Tab.Panels>
      </Tab.Group>
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Two' }))

    await waitFor(() => {
      expect(onCleanup).toHaveBeenCalledWith('cleanup')
    })
  })

  it('works when options.initialState is undefined', () => {
    const View = JsonComponent(
      {
        type: 'div',
        children: ['InitialState undefined works'],
      },
      {
        initialState: undefined,
      }
    )

    render(<View />)
    expect(screen.getByText('InitialState undefined works')).toBeInTheDocument()
  })

  it('works when options.actions is undefined', () => {
    const View = JsonComponent(
      {
        type: 'button',
        props: { onClick: '{{unknownAction}}' },
        children: ['Actions undefined works'],
      },
      {
        actions: undefined,
      }
    )

    render(<View />)
    expect(() => fireEvent.click(screen.getByText('Actions undefined works'))).not.toThrow()
  })

  it('works when options.components is undefined', () => {
    const View = JsonComponent(
      {
        type: 'div',
        children: ['Components undefined works'],
      },
      {
        components: undefined,
      }
    )

    render(<View />)
    expect(screen.getByText('Components undefined works')).toBeInTheDocument()
  })

  it('works when options.contexts is undefined', () => {
    const View = JsonComponent(
      {
        type: 'div',
        children: ['Contexts undefined works'],
      },
      {
        contexts: undefined,
      }
    )

    render(<View />)
    expect(screen.getByText('Contexts undefined works')).toBeInTheDocument()
  })

  it('triggers onMount action on mount', async () => {
    const onReady = vi.fn()
    const View = JsonComponent(
      {
        type: 'div',
        children: ['onMount probe'],
      },
      {
        actions: {
          onMount: "if (typeof props.onReady === 'function') { props.onReady('mounted') }",
        },
      }
    )

    render(<View onReady={onReady} />)

    await waitFor(() => {
      expect(onReady).toHaveBeenCalledWith('mounted')
    })
  })

  it('does not throw when onMount is not provided', () => {
    const View = JsonComponent({
      type: 'div',
      children: ['No lifecycle actions provided'],
    })

    const { unmount } = render(<View />)
    expect(() => unmount()).not.toThrow()
  })

  it('exposes startTransition to actions and isPending to template bindings', async () => {
    const TransitionView = JsonComponent(
      {
        type: 'div',
        children: [
          { type: 'p', children: ['Pending: {{isPending}}'] },
          { type: 'button', props: { onClick: '{{runTransition}}' }, children: ['Run Transition'] },
          { type: 'p', children: ['Status: {{state.status}}'] },
        ],
      },
      {
        initialState: { status: 'idle' },
        actions: {
          runTransition:
            "if (typeof startTransition === 'function') { startTransition(() => setState({ status: 'done' })) }",
        },
      }
    )

    render(<TransitionView />)

    expect(screen.getByText('Pending: false')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Run Transition'))

    expect(await screen.findByText('Status: done')).toBeInTheDocument()
    expect(screen.getByText(/Pending:/)).toBeInTheDocument()
  })

  it('supports $if and $each directives in template nodes', () => {
    const DirectivesView = JsonComponent(
      {
        type: 'section',
        children: [
          {
            type: 'ul',
            $if: '{{state.showList}}',
            children: [
              {
                type: 'li',
                $each: '{{state.items}}',
                $as: 'item',
                $key: '{{item.id}}',
                children: ['{{item.name}}'],
              },
            ],
          },
          { type: 'button', props: { onClick: '{{toggle}}' }, children: ['toggle'] },
        ],
      },
      {
        initialState: {
          showList: true,
          items: [
            { id: 1, name: 'Item A' },
            { id: 2, name: 'Item B' },
          ],
        },
        actions: {
          toggle: 'setState((draft) => { draft.showList = !draft.showList })',
        },
      }
    )

    render(<DirectivesView />)

    expect(screen.getByText('Item A')).toBeInTheDocument()
    expect(screen.getByText('Item B')).toBeInTheDocument()

    fireEvent.click(screen.getByText('toggle'))
    expect(screen.queryByText('Item A')).not.toBeInTheDocument()
  })

  it('shows fallback when template fails zod validation', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const InvalidView = JsonComponent({
      type: 'div',
      $if: 123 as unknown as string,
      children: ['invalid'],
    })

    render(<InvalidView />)

    expect(screen.getByText('Template schema 驗證失敗')).toBeInTheDocument()
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })
})
