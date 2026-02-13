import type { TemplateNode } from '@/lib/types'

export const fragmentDemoTemplate: TemplateNode = {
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
      children: ['React.Fragment Demo'],
    },
    {
      type: 'React.Fragment',
      children: [
        {
          type: 'p',
          children: ['這段內容由 React.Fragment 包住（不會產生額外 DOM）。'],
        },
        {
          type: 'p',
          children: ['Count: {{state.count}}'],
        },
      ],
    },
    {
      type: 'button',
      props: {
        onClick: '{{increment}}',
      },
      children: ['+1'],
    },
  ],
}
