import { jsonToJsx, jsxToJson } from '@/lib/jsxJsonConverter'
import type { TemplateNode } from '@/lib/types'

describe('jsxJsonConverter', () => {
  it('converts jsx string to template json', () => {
    const jsx = `<div className="box"><h1>{title}</h1><button onClick={increment}>+</button>{children}</div>`

    const json = jsxToJson(jsx)

    expect(json.type).toBe('div')
    expect(json.props).toEqual({ className: 'box' })
    expect(json.children?.[0]).toEqual({ type: 'h1', children: ['{{title}}'] })
    expect(json.children?.[1]).toEqual({
      type: 'button',
      props: { onClick: '{{increment}}' },
      children: ['+'],
    })
    expect(json.children?.[2]).toEqual({ type: 'slot', name: 'children' })
  })

  it('converts template json to jsx string', () => {
    const json: TemplateNode = {
      type: 'div',
      props: { className: 'box' },
      children: [
        { type: 'h1', children: ['{{title}}'] },
        { type: 'button', props: { onClick: '{{increment}}' }, children: ['+'] },
        { type: 'slot', name: 'children' },
      ],
    }

    const jsx = jsonToJsx(json)

    expect(jsx).toContain('<div className="box">')
    expect(jsx).toContain('<h1>{title}</h1>')
    expect(jsx).toContain('<button onClick={increment}>+</button>')
    expect(jsx).toContain('{children}')
  })

  it('supports mixed interpolation in text', () => {
    const json: TemplateNode = {
      type: 'p',
      children: ['Count: {{state.count}}'],
    }

    const jsx = jsonToJsx(json)
    expect(jsx).toBe('<p>{`Count: ${state.count}`}</p>')
  })

  it('converts conditional jsx to $if directive', () => {
    const jsx = '{state.showList && <ul><li>Visible</li></ul>}'

    const json = jsxToJson(jsx)

    expect(json.type).toBe('ul')
    expect(json.$if).toBe('{{state.showList}}')
    expect(jsonToJsx(json)).toContain('{state.showList && <ul>')
  })

  it('converts map jsx to $each/$as/$key directives', () => {
    const jsx = '{items.map((item) => <li key={item.id}>{item.name}</li>)}'

    const json = jsxToJson(jsx)

    expect(json.type).toBe('li')
    expect(json.$each).toBe('{{items}}')
    expect(json.$as).toBe('item')
    expect(json.$key).toBe('{{item.id}}')
    expect(json.children).toEqual(['{{item.name}}'])

    const jsxBack = jsonToJsx(json)
    expect(jsxBack).toContain('.map((item, $index) =>')
    expect(jsxBack).toContain('key={item.id}')
  })

  it('converts map block return with index alias to $index semantics', () => {
    const jsx = '{items.map((item, idx) => { return <li key={idx}>{idx}</li> })}'

    const json = jsxToJson(jsx)

    expect(json.type).toBe('li')
    expect(json.$each).toBe('{{items}}')
    expect(json.$as).toBe('item')
    expect(json.$key).toBe('{{$index}}')
    expect(json.children).toEqual(['{{$index}}'])

    const jsxBack = jsonToJsx(json)
    expect(jsxBack).toContain('key={$index}')
  })

  it('converts jsx fragment syntax to React.Fragment node', () => {
    const jsx = '<><p>A</p><p>B</p></>'

    const json = jsxToJson(jsx)

    expect(json.type).toBe('React.Fragment')
    expect(json.children).toEqual([{ type: 'p', children: ['A'] }, { type: 'p', children: ['B'] }])
  })

  it('converts map returning keyed React.Fragment with multiple children', () => {
    const jsx = '{items.map((item) => <React.Fragment key={item.id}><h4>{item.title}</h4><p>{item.desc}</p></React.Fragment>)}'

    const json = jsxToJson(jsx)

    expect(json.type).toBe('React.Fragment')
    expect(json.$each).toBe('{{items}}')
    expect(json.$as).toBe('item')
    expect(json.$key).toBe('{{item.id}}')
    expect(json.children).toEqual([
      { type: 'h4', children: ['{{item.title}}'] },
      { type: 'p', children: ['{{item.desc}}'] },
    ])

    const jsxBack = jsonToJsx(json)
    expect(jsxBack).toContain('.map((item, $index) =>')
    expect(jsxBack).toContain('key={item.id}')
    expect(jsxBack).toContain('<h4>{item.title}</h4>')
    expect(jsxBack).toContain('<p>{item.desc}</p>')
  })

  it("supports composite key expression roundtrip (item.id + '-' + index)", () => {
    const jsx = "{items.map((item, idx) => <li key={item.id + '-' + idx}>{item.name}</li>)}"

    const json = jsxToJson(jsx)

    expect(json.type).toBe('li')
    expect(json.$each).toBe('{{items}}')
    expect(json.$as).toBe('item')
    expect(json.$key).toBe("{{item.id + '-' + $index}}")

    const jsxBack = jsonToJsx(json)
    expect(jsxBack).toContain("key={item.id + '-' + $index}")
    expect(jsxBack).toContain('.map((item, $index) =>')
  })
})
