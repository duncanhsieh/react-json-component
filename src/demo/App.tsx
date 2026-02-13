import { createContext, Fragment, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { json } from '@codemirror/lang-json'
import { Tab } from '@headlessui/react'

import { JsonComponent, jsonToJsx } from '@/lib'
import type { TemplateNode } from '@/lib/types'
import { asyncFetchTemplate } from './examples/async-fetch'
import { contextTemplate } from './examples/context-demo'
import { counterTemplate } from './examples/counter'
import { directivesDemoTemplate } from './examples/directives-demo'
import { fragmentDemoTemplate } from './examples/fragment-demo'
import { headlessTabsTemplate } from './examples/headless-tabs'
import { mixedActionsDemoTemplate } from './examples/mixed-actions-demo'
import { transitionDemoTemplate } from './examples/transition-demo'

type ThemeContextValue = { mode: 'light' | 'dark' }

const ThemeContext = createContext<ThemeContextValue>({ mode: 'light' })

const Counter = JsonComponent(counterTemplate, {
  initialState: { count: 0 },
  actions: {
    increment: 'setState({ count: Number(state.count || 0) + 1 })',
  },
})

const AsyncDemo = JsonComponent(asyncFetchTemplate, {
  initialState: {
    status: 'idle',
    message: '',
  },
  actions: {
    fetchMessage: "setState({ status: 'loading' }); await Promise.resolve(); setState({ status: 'done', message: 'Data loaded' });",
  },
})

const ContextDemo = JsonComponent(contextTemplate, {
  contexts: {
    themeContext: ThemeContext,
  },
})

const DirectivesDemo = JsonComponent(directivesDemoTemplate, {
  initialState: {
    showList: true,
    items: [
      { id: 1, name: 'Item 1' },
      { id: 2, name: 'Item 2' },
    ],
  },
  actions: {
    toggleList: 'setState((draft) => { draft.showList = !draft.showList })',
    addItem:
      "setState((draft) => { const next = (Array.isArray(draft.items) ? draft.items.length : 0) + 1; if (!Array.isArray(draft.items)) { draft.items = [] }; draft.items.push({ id: next, name: `Item ${next}` }) })",
  },
})

const MixedActionsDemo = JsonComponent(mixedActionsDemoTemplate, {
  initialState: {
    count: 0,
  },
  actions: {
    addByString: 'setState((draft) => { draft.count = Number(draft.count || 0) + 1 })',
    addByFunction: ({ state, setState }) => {
      setState({ count: Number(state.count || 0) + 2 })
    },
  },
})

const FragmentDemo = JsonComponent(fragmentDemoTemplate, {
  initialState: {
    count: 0,
  },
  actions: {
    increment: 'setState((draft) => { draft.count = Number(draft.count || 0) + 1 })',
  },
  components: {
    'React.Fragment': Fragment,
  },
})

const TransitionDemo = JsonComponent(transitionDemoTemplate, {
  initialState: {
    status: 'idle',
  },
  actions: {
    runTransition:
      "if (typeof startTransition === 'function') { startTransition(() => setState({ status: 'done' })) }",
  },
})

const HeadlessTabsDemo = JsonComponent(headlessTabsTemplate, {
  components: {
    'Tab.Group': Tab.Group,
    'Tab.List': Tab.List,
    Tab,
    'Tab.Panels': Tab.Panels,
    'Tab.Panel': Tab.Panel,
  },
})

const UnmountProbe = JsonComponent(
  {
    type: 'div',
    children: ['Tab 1 mounted. 切換到 Tab 2 會觸發 onMount 回傳的 cleanup。'],
  },
  {
    actions: {
      onMount: "return () => { if (typeof props.onCleanup === 'function') { props.onCleanup('onMount cleanup 已觸發') } }",
    },
  }
)

const unmountProbeTemplate: TemplateNode = {
  type: 'div',
  children: ['Tab 1 mounted. 切換到 Tab 2 會觸發 onMount 回傳的 cleanup。'],
}

type DemoSliceProps = {
  title: string
  template: TemplateNode
  children: React.ReactNode
}

function DemoSlice({ title, template, children }: DemoSliceProps) {
  const jsonSource = JSON.stringify(template, null, 2)
  const jsxSource = jsonToJsx(template)

  return (
    <section style={{ border: '1px solid #d1d5db', borderRadius: 8, padding: 16 }}>
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr 1fr', alignItems: 'start' }}>
        <div>
          <p style={{ marginTop: 0, marginBottom: 8, fontWeight: 600 }}>Rendered</p>
          {children}
        </div>

        <div>
          <p style={{ marginTop: 0, marginBottom: 8, fontWeight: 600 }}>JSON</p>
          <CodeMirror
            value={jsonSource}
            editable={false}
            extensions={[json()]}
            height="260px"
            basicSetup={{
              lineNumbers: true,
              foldGutter: false,
              highlightActiveLine: false,
              highlightActiveLineGutter: false,
            }}
          />
        </div>

        <div>
          <p style={{ marginTop: 0, marginBottom: 8, fontWeight: 600 }}>JSX</p>
          <pre
            style={{
              margin: 0,
              whiteSpace: 'pre-wrap',
              background: '#0b1020',
              color: '#e5e7eb',
              borderRadius: 8,
              padding: 12,
              minHeight: 260,
              fontSize: 12,
              overflow: 'auto',
            }}
          >
            {jsxSource}
          </pre>
        </div>
      </div>
    </section>
  )
}

function App() {
  const [mode, setMode] = useState<'light' | 'dark'>('light')
  const [cleanupMessage, setCleanupMessage] = useState('尚未觸發 cleanup')

  return (
    <ThemeContext value={{ mode }}>
      <main style={{ display: 'grid', gap: 16, padding: 24 }}>
        <h1>JsonComponent Demo</h1>
        <button onClick={() => setMode((prev) => (prev === 'light' ? 'dark' : 'light'))}>Toggle Theme</button>
        <DemoSlice title="Counter" template={counterTemplate}>
          <Counter title="Counter" />
        </DemoSlice>

        <DemoSlice title="Async Fetch" template={asyncFetchTemplate}>
          <AsyncDemo />
        </DemoSlice>

        <DemoSlice title="Transition" template={transitionDemoTemplate}>
          <TransitionDemo />
        </DemoSlice>

        <DemoSlice title="Context" template={contextTemplate}>
          <ContextDemo />
        </DemoSlice>

        <DemoSlice title="$if / $each / $key / $as" template={directivesDemoTemplate}>
          <DirectivesDemo />
        </DemoSlice>

        <DemoSlice title="Mixed Actions (string + function)" template={mixedActionsDemoTemplate}>
          <MixedActionsDemo />
        </DemoSlice>

        <DemoSlice title="React.Fragment" template={fragmentDemoTemplate}>
          <FragmentDemo />
        </DemoSlice>

        <DemoSlice title="Headless UI Tabs" template={headlessTabsTemplate}>
          <HeadlessTabsDemo />
        </DemoSlice>

        <DemoSlice title="onMount Cleanup (Tabs 切換)" template={unmountProbeTemplate}>
          <Tab.Group>
            <Tab.List style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <Tab style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6 }}>Tab 1</Tab>
              <Tab style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6 }}>Tab 2</Tab>
            </Tab.List>
            <Tab.Panels>
              <Tab.Panel>
                <UnmountProbe onCleanup={setCleanupMessage} />
              </Tab.Panel>
              <Tab.Panel>
                <div>Tab 2 active</div>
              </Tab.Panel>
            </Tab.Panels>
          </Tab.Group>
          <p data-testid="unmount-message">{cleanupMessage}</p>
        </DemoSlice>
      </main>
    </ThemeContext>
  )
}

export default App
