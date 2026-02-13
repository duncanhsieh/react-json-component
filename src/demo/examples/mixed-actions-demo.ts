import type { TemplateNode } from '@/lib/types'

export const mixedActionsDemoTemplate: TemplateNode = {
  type: 'section',
  props: {
    style: {
      border: '1px solid #d1d5db',
      borderRadius: 8,
      padding: 16,
      maxWidth: 460,
    },
  },
  children: [
    {
      type: 'h3',
      children: ['Mixed Actions Demo (string + function)'],
    },
    {
      type: 'p',
      children: ['Count: {{state.count}}'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{addByString}}',
        style: { marginRight: 8 },
      },
      children: ['+1 (string action)'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{addByFunction}}',
      },
      children: ['+2 (function action)'],
    },
  ],
}
