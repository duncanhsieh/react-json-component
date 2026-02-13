import type { TemplateNode } from '@/lib/types'

export const counterTemplate: TemplateNode = {
  type: 'div',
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
      type: 'h2',
      children: ['{{props.title}}'],
    },
    {
      type: 'p',
      children: ['Count: {{state.count}}'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{increment}}',
      },
      children: ['+'],
    },
    {
      type: 'slot',
      name: 'children',
    },
  ],
}
