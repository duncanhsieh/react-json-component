import type { TemplateNode } from '@/lib/types'

export const contextTemplate: TemplateNode = {
  type: 'section',
  props: {
    style: {
      border: '1px solid #d1d5db',
      borderRadius: 8,
      padding: 16,
      maxWidth: 360,
    },
  },
  children: [
    {
      type: 'h3',
      children: ['Context Demo'],
    },
    {
      type: 'p',
      children: ['Current mode: {{contexts.themeContext.mode}}'],
    },
  ],
}
