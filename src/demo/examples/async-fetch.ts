import type { TemplateNode } from '@/lib/types'

export const asyncFetchTemplate: TemplateNode = {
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
      children: ['Async Fetch Demo'],
    },
    {
      type: 'p',
      children: ['Status: {{state.status}}'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{fetchMessage}}',
      },
      children: ['Fetch'],
    },
    {
      type: 'p',
      children: ['{{state.message}}'],
    },
  ],
}
