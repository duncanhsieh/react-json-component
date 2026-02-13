JsonComponent 動態組件引擎技術規格書

1. 概述 (Overview)

JsonComponent 是一個基於 React 核心 API (React.createElement) 打造的高效能動態組件引擎。其核心目的在於將 JSON 結構（AST 語法樹）轉換為具備狀態管理、邏輯處理及外部組件依賴的完整 React 組件。

此架構捨棄了傳統的 JSX 字串解析，改採 JSON 驅動（JSON-Driven），大幅提升了渲染效能與安全性。特別適用於「低代碼（Low-code）平台」、「動態表單」、「自訂 UI 系統」或任何需要透過視覺化編輯器產生頁面的場景。

2. 核心架構與能力 (Core Capabilities)

2.1 JSON 驅動渲染 (JSON-Driven Rendering)

透過遞迴走訪 JSON 樹狀結構，使用原生的 React.createElement 進行渲染，無需額外的字串解析成本。

支援標準 HTML 標籤與自定義 React 組件的動態映射。

2.2 雙向變數綁定 (Data Binding {{ }})

提供模板語法 {{變數路徑}}，可將屬性 (Props)、狀態 (State) 與行為 (Actions) 動態注入到 JSON 結構中。

2.3 微型狀態管理 (Zustand State Management)

每個實例皆自動配置獨立的 Zustand Store（Scoped State）。

支援狀態讀取 ({{state.xxx}}) 與狀態更新 (setState)。

2.4 邏輯字串化與沙箱執行 (Stringified Actions)

將 JavaScript 互動邏輯（如 API 請求、資料處理）以字串形式儲存。

內建安全編譯器，在執行期動態轉換為函數並注入上下文 (state, setState, props, contexts)。

3. 資料結構與 API 規格 (Data Schema & API)

3.1 資料庫儲存格式 (JSON Schema)

單一動態組件在資料庫中的儲存結構升級為 JSON 樹狀格式：

{
  "id": "counter_001",
  "template": {
    "type": "div",
    "props": {
      "className": "p-4 border rounded"
    },
    "children": [
      {
        "type": "h1",
        "children": ["{{props.title}}"]
      },
      {
        "type": "p",
        "children": ["Count: ", "{{state.count}}"]
      },
      {
        "type": "button",
        "props": {
          "onClick": "{{increment}}",
          "className": "bg-blue-500 text-white px-2 py-1"
        },
        "children": ["+"]
      },
      {
        "type": "slot",
        "name": "children"
      }
    ]
  },
  "initialState": {
    "count": 0
  },
  "actions": {
    "increment": "setState({ count: state.count + 1 })",
    "fetchData": "const res = await fetch('/api/data'); const data = await res.json(); setState({ data });",
    "logUser": "console.log('Current User Context:', contexts.userContext);"
  }
}


3.2 JsonComponent API 定義

函式簽名：
const DynamicComponent = JsonComponent(templateJson, options);

參數說明：

templateJson (Object) 

$$必填$$

: 描述 UI 結構的 JSON AST 對象。

options (Object) 

$$可選$$

:

initialState (Object): 組件的初始狀態。

actions (Record<string, string>): 以字串表示的邏輯函數集合。

components (Record<string, React.ComponentType>): 允許在 templateJson 中引用的 React 組件對映表（如 Headless UI）。

contexts (Record<string, React.Context>): 允許注入 React Context，以便在 actions 或模板中取得 Provider 帶來的值。

回傳值：

返回一個標準的 React Functional Component。

4. 變數綁定與作用域 (Data Binding & Scope)

4.1 雙大括號插值語法 ({{ }})

系統在渲染每一層節點的 props 與 children 時，會自動解析 {{ }}：

存取 Props：{{props.userName}}

存取 State：{{state.count}}

存取 Context：{{contexts.themeContext.mode}}

綁定事件 (Actions)：在 onClick 等事件中綁定 {{increment}}。

渲染子組件 (Slot)：使用特殊的 Node Type {"type": "slot", "name": "children"} 來渲染 React 傳入的 {children}。

4.2 Action 執行上下文

在 actions 邏輯中，系統會自動注入以下參數供調用：

state: 最新狀態。

setState: 狀態更新函數。

props: 當前屬性。

contexts: 透過 options.contexts 注入並由 useContext 解析後的 Context 值集合（可用於取得全域狀態如 User、Theme 等）。

5. 進階考量與系統防護 (Advanced Design)

5.1 XSS 防護與安全性 (Security)

渲染層安全：改用 React.createElement 與 JSON 後，React 原生機制會自動跳脫 (Escape) 文字節點，徹底杜絕了透過 UI 模板注入 HTML/Script 的 XSS 風險。

邏輯層安全 (Sandbox)：actions 仍使用 new Function 編譯，需配合前端的 Content Security Policy (CSP)，並在生成環境中考慮使用 Web Worker 或 Proxy 隔離全域變數 (window, document)。

5.2 渲染引擎效能 (Performance)

無 AST 轉換成本：因傳入即為 JSON，省去了最耗時的字串 Parse 過程。

遞迴快取：對於沒有動態綁定 ({{ }}) 的純靜態 JSON 節點，可於底層實作 React.memo 或靜態節點提升 (Static Hoisting) 來減少重繪。

6. 驗收標準 (Acceptance Criteria)

6.1 JSON 渲染能力

系統能正確遞迴解析 JSON 樹，並透過 React.createElement 產出對應的 DOM 結構。

能正確對應 options.components 注入的外部組件（例如 JSON 中 type: "Checkbox" 能正確渲染為 Headless UI 的 Checkbox）。

6.2 動態綁定解析

文字節點包含 {{state.xxx}} 或 {{props.xxx}} 時，能正確替換為實際變數值，並處理字串串接（例如 ["Count: ", "{{state.count}}"]）。

事件屬性（如 onClick）綁定 {{actionName}} 時，能正確對應並執行編譯後的 Action 函數。

特殊節點 {"type": "slot", "name": "children"} 能正確渲染為傳入的 React 子元素。

6.3 狀態與邏輯運作

在 actions 內部呼叫 setState 能夠正確更新狀態，並即時觸發依賴該狀態的 JSON 節點重新渲染。

支援非同步邏輯（async/await），例如 API 請求後的狀態更新不造成 React 報錯或記憶體流失。

能在 actions 邏輯中透過 contexts 正確取得上層 Provider 傳遞下來的資料。

7. 測試要求 (Testing Requirements)

7.1 單元測試 (Unit Testing)

變數解析器測試 (Resolver Tests)：針對插值正則表達式或解析函數進行測試，確保 {{props.name}} 能從 bindings 物件中正確提取深層次的值（支援如 {{state.user.profile.age}} 的點表達式）。

編譯器測試 (Compiler Tests)：驗證 actions 字串是否能被安全且正確地轉為函數，且 setState 的 this 指向或閉包變數不會遺失，並確保 contexts 參數正確注入。

7.2 整合測試 (Integration Testing)

動態更新測試：掛載組件後，模擬點擊觸發 state 更新，驗證對應的 DOM 文字節點是否即時變更，且沒有重新掛載（Remount）整個組件樹。

Context 注入測試：透過上層 Provider 包覆生成的組件，驗證動態組件的 Action 與 Template 是否能成功接收並響應 Context 的變更。

容錯渲染測試：傳入缺少 type 的 JSON 節點，或綁定了不存在的 {{action}} 時，引擎應在 Console 拋出警告，並忽略該節點或跳過事件，而非中斷整個畫面的渲染。

8. 概念性實作參考 (Conceptual Implementation)

import React, { useMemo, useEffect, useContext } from 'react';
import { create } from 'zustand';
import get from 'lodash/get'; // 推薦使用 lodash.get 來解析深度路徑

/**
 * 輔助函數：解析 {{ }} 綁定語法
 */
const resolveBinding = (value, bindings) => {
  if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}')) {
    const path = value.slice(2, -2).trim();
    // 支援從 props, state, contexts 或 actions 中提取
    return get(bindings, path) || ''; 
  }
  return value;
};

/**
 * 核心遞迴渲染引擎
 */
const renderNode = (node, bindings, components) => {
  // 1. 處理純文字或數字
  if (typeof node === 'string' || typeof node === 'number') {
    return resolveBinding(node, bindings);
  }
  if (!node || typeof node !== 'object') return null;

  // 2. 處理 Slot (React Children)
  if (node.type === 'slot' && node.name === 'children') {
    return bindings.children;
  }

  // 3. 決定要渲染的元件 (HTML 標籤 或 自定義組件)
  const Component = components[node.type] || node.type;

  // 4. 解析 Props 與 Events
  const resolvedProps = {};
  for (const [key, value] of Object.entries(node.props || {})) {
    if (typeof value === 'string' && value.startsWith('{{')) {
      // 若為事件 (如 onClick)，直接綁定函數引用
      resolvedProps[key] = resolveBinding(value, bindings);
    } else {
      // 其他一般屬性
      resolvedProps[key] = value;
    }
  }

  // 5. 遞迴解析 Children
  const resolvedChildren = (node.children || []).map((child, index) => {
    const childElement = renderNode(child, bindings, components);
    // 簡單補上 key 避免 React 警告 (實務上建議資料庫產出 unique ID)
    return React.isValidElement(childElement) 
      ? React.cloneElement(childElement, { key: index }) 
      : childElement;
  });

  // 6. 建立 React 元素
  return React.createElement(Component, resolvedProps, ...resolvedChildren);
};

/**
 * JsonComponent 主程式
 */
export const JsonComponent = (templateJson, options = {}) => {
  const { initialState = {}, actions = {}, components = {}, contexts = {} } = options;

  // 編譯 Action 字串 (加入 contexts 參數)
  const compiledActions = {};
  Object.keys(actions).forEach(key => {
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    try {
      compiledActions[key] = new AsyncFunction('state', 'setState', 'props', 'contexts', actions[key]);
    } catch (error) {
      console.error(`編譯 Action [${key}] 失敗:`, error);
      compiledActions[key] = () => {};
    }
  });

  // 回傳 React 組件
  return React.memo((props) => {
    const { children, ...restProps } = props;

    // 解析傳入的 Contexts (確保 keys 數量與順序在生命週期內不變)
    const contextValues = {};
    for (const [key, ctx] of Object.entries(contexts)) {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      contextValues[key] = useContext(ctx);
    }

    // 初始化 Zustand Store
    const useStore = useMemo(() => create((set) => ({
      ...initialState,
      setState: (update) => set((state) => ({ ...state, ...(typeof update === 'function' ? update(state) : update) })),
    })), []);

    const state = useStore();

    // 將 actions 與當前 state/props/contexts 綁定
    const boundActions = useMemo(() => {
      const bound = {};
      Object.keys(compiledActions).forEach(key => {
        bound[key] = () => compiledActions[key](state, state.setState, restProps, contextValues);
      });
      return bound;
    }, [state, restProps, contextValues]);

    // 生命週期
    useEffect(() => {
      if (boundActions.onMount) boundActions.onMount();
      return () => { if (boundActions.onUnmount) boundActions.onUnmount(); };
    }, []);

    // 準備上下文 Bindings，讓 template 也可以透過 {{contexts.xxx}} 讀取
    const bindings = {
      state,
      props: restProps,
      contexts: contextValues,
      children,
      ...boundActions,
    };

    // 啟動渲染引擎
    return (
      <ErrorBoundary fallback={<div>組件渲染錯誤</div>}>
        {renderNode(templateJson, bindings, components)}
      </ErrorBoundary>
    );
  });
};

// 簡單的 ErrorBoundary 實作 (須為 Class Component)
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError(error) { return { hasError: true }; }
  componentDidCatch(error, errorInfo) { console.error("JsonComponent Render Error:", error); }
  render() { 
    if (this.state.hasError) return this.props.fallback; 
    return this.props.children; 
  }
}
