# JsonComponent

JSON 驅動的 React 19 動態組件引擎，目標是把 CMS 或低代碼平台產生的 JSON AST 直接渲染成 React UI，並支援狀態、邏輯、Context 與外部元件映射。

## 核心特性

- JSON AST 遞迴渲染（`React.createElement`）
- `{{...}}` 綁定語法（`state / props / contexts / actions / isPending`）
- `zustand + immer middleware` 實例級狀態管理
- actions 支援兩種輸入：
  - `string`（動態編譯）
  - `function`（直接傳入）
- lifecycle：`onMount` 可回傳 cleanup function（於 unmount 執行）
- React 19 `useTransition` 整合：scope 注入 `startTransition`，模板可讀 `{{isPending}}`
- Next.js SSR 模式：`NextJsonComponent`（無 actions / contexts）
- 直接輸出 HTML：`renderNextJsonComponentToHtml(...)`
- JSON 指令：`$if`, `$each`, `$key`, `$as`
- JSX / JSON 雙向轉換：`jsxToJson`, `jsonToJsx`
- Zod runtime schema 驗證（template / options）

---

## 快速開始

```bash
npm install
npm run dev
```

開發時會啟動 demo，包含每段案例的三欄視圖：
1. Rendered（實際渲染）
2. JSON（CodeMirror）
3. JSX（由 `jsonToJsx` 轉換）

---

## 專案結構

```text
src/
  lib/
    JsonComponent.tsx        # 核心工廠
    NextJsonComponent.tsx    # Next SSR 專用工廠 + HTML 輸出 helper
    renderNode.ts            # JSON AST 遞迴渲染 + 指令處理
    resolveBinding.ts        # {{...}} 綁定解析
    compileActions.ts        # actions 編譯/包裝
    jsxJsonConverter.ts      # jsxToJson / jsonToJsx
    schema.ts                # Zod 驗證
    types.ts                 # 型別定義
  demo/
    App.tsx                  # demo 入口（三欄 Slice）
    examples/                # 各 demo template
  __tests__/                 # 單元與整合測試
```

---

## `JsonComponent` API

```ts
const DynamicComponent = JsonComponent(templateJson, options)
```

### `options`

- `initialState?: Record<string, unknown>`
- `actions?: Record<string, string | ActionHandler>`
- `components?: Record<string, React.ElementType>`
- `contexts?: Record<string, React.Context<any>>`

### `ActionHandler`（function 版 actions）

```ts
type ActionHandler = (scope: {
  state: Record<string, unknown>
  setState: (update: SetStateUpdate) => void
  props: Record<string, unknown>
  contexts: Record<string, unknown>
  startTransition?: (callback: () => void) => void
}) => unknown | Promise<unknown>
```

---

## `NextJsonComponent` API（SSR 模式）

```ts
const SsrComponent = NextJsonComponent(templateJson, options)
```

### `options`

- `components?: Record<string, React.ElementType>`

> `NextJsonComponent` 為嚴格 SSR 模式，不支援 `actions` / `contexts`。

### 直接輸出 HTML

```ts
import { renderNextJsonComponentToHtml } from '@/lib'

const html = renderNextJsonComponentToHtml(
  {
    type: 'article',
    props: { className: 'card' },
    children: ['Hello {{props.name}}']
  },
  { name: 'Next SSR' }
)

// <article class="card">Hello Next SSR</article>
```

### Next.js（App Router）範例

```ts
// app/page.tsx (Server Component)
import { renderNextJsonComponentToHtml } from 'json-component'

const template = {
  type: 'main',
  children: [{ type: 'h1', children: ['{{props.title}}'] }],
}

export default async function Page() {
  const html = renderNextJsonComponentToHtml(template, { title: 'SSR Page' })
  return <div dangerouslySetInnerHTML={{ __html: html }} />
}
```

---

## JSON 指令語法

### 條件渲染 `$if`

```json
{ "type": "div", "$if": "{{state.show}}", "children": ["Visible"] }
```

### 迴圈渲染 `$each / $as / $key`

```json
{
  "type": "li",
  "$each": "{{state.items}}",
  "$as": "item",
  "$key": "{{item.id}}",
  "children": ["{{item.name}}"]
}
```

迴圈中可使用 `$index`（例如複合 key：`{{item.id + '-' + $index}}`）。

---

## 轉換器（JSX ⇄ JSON）

```ts
import { jsxToJson, jsonToJsx } from '@/lib'
```

- 支援一般 JSX 節點、`{children}` slot、`&&` 條件、`.map()` 迴圈
- 支援 `React.Fragment` 與 `<>...</>`
- `JSXSpreadAttribute` 目前會略過

---

## 驗證與容錯

- 建構 `JsonComponent` 時會先做 Zod 驗證：
  - template 驗證失敗：console error + fallback `Template schema 驗證失敗`
  - options 驗證失敗：console error，使用安全預設
- 事件 props（`on*`）若解析後不是 function，會警告並忽略，不中斷渲染。

---

## 開發命令

```bash
npm run dev        # 啟動 demo
npm run test:run   # 跑全部 Vitest
npm run build      # 產生型別 + library bundle
```

---

## 測試範圍

- `compileActions.test.ts`：string/function actions、startTransition、immer updater
- `renderNode.test.tsx`：slot、事件保護、`$if/$each` 指令
- `jsxJsonConverter.test.ts`：雙向 roundtrip（含條件、迴圈、fragment、複合 key）
- `JsonComponent.test.tsx`：整體整合（context、lifecycle、transitions、headlessui）
- `NextJsonComponent.test.tsx`：SSR 模式渲染、slot、component mapping、HTML 字串輸出
- `schema.test.ts`：Zod 規則

---

## 技術棧

- React 19
- TypeScript
- Vite + Vitest
- Zustand + Immer
- Zod
- Headless UI（demo）
- CodeMirror（demo JSON viewer）
