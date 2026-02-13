import type { TemplateNode } from '@/lib/types'

export const transitionDemoTemplate: TemplateNode = {
  type: 'section',
  props: {
    style: {
      border: '1px solid #d1d5db',
      borderRadius: 8,
      padding: 16,
      maxWidth: 420,
    },
  },
  children: [
    {
      type: 'h3',
      children: ['Transition Demo'],
    },
    {
      type: 'p',
      children: ['Pending: {{isPending}}'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{runTransition}}',
      },
      children: ['Run Transition'],
    },
    {
      type: 'p',
      children: ['Status: {{state.status}}'],
    },
  ],
}
