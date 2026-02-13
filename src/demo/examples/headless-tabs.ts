import type { TemplateNode } from '@/lib/types'

export const headlessTabsTemplate: TemplateNode = {
  type: 'div',
  props: {
    style: {
      border: '1px solid #d1d5db',
      borderRadius: 8,
      padding: 16,
      maxWidth: 480,
    },
  },
  children: [
    { type: 'h3', children: ['Headless UI Tabs'] },
    {
      type: 'Tab.Group',
      children: [
        {
          type: 'Tab.List',
          props: {
            style: { display: 'flex', gap: 8, marginBottom: 8 },
          },
          children: [
            {
              type: 'Tab',
              props: { style: { padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6 } },
              children: ['Overview'],
            },
            {
              type: 'Tab',
              props: { style: { padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6 } },
              children: ['Details'],
            },
          ],
        },
        {
          type: 'Tab.Panels',
          children: [
            {
              type: 'Tab.Panel',
              children: ['Overview panel from JsonComponent'],
            },
            {
              type: 'Tab.Panel',
              children: ['Details panel from JsonComponent'],
            },
          ],
        },
      ],
    },
  ],
}
