import type { TemplateNode } from '@/lib/types'

export const directivesDemoTemplate: TemplateNode = {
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
      children: ['Conditional + Loop Demo'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{toggleList}}',
        style: { marginRight: 8 },
      },
      children: ['Toggle List'],
    },
    {
      type: 'button',
      props: {
        onClick: '{{addItem}}',
      },
      children: ['Add Item'],
    },
    {
      type: 'ul',
      $if: '{{state.showList}}',
      props: {
        style: { marginTop: 12 },
      },
      children: [
        {
          type: 'li',
          $each: '{{state.items}}',
          $as: 'item',
          $key: '{{item.id}}',
          children: ['{{item.name}}'],
        },
      ],
    },
  ],
}
