import { fireEvent, render, screen } from '@testing-library/react'

import { JsonComponent } from '@/lib/JsonComponent'

describe('JsonComponent error handling', () => {
  it('skips invalid node without crashing', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const BadNodeView = JsonComponent({
      children: ['missing type'],
    })

    render(<BadNodeView />)
    expect(warnSpy).toHaveBeenCalled()

    warnSpy.mockRestore()
  })

  it('ignores missing action binding safely', () => {
    const MissingActionView = JsonComponent({
      type: 'button',
      props: { onClick: '{{unknownAction}}' },
      children: ['click'],
    })

    render(<MissingActionView />)
    expect(() => fireEvent.click(screen.getByText('click'))).not.toThrow()
  })

  it('renders fallback ui when render crashes', () => {
    const ThrowingComp = () => {
      throw new Error('boom')
    }

    const ErrorView = JsonComponent(
      {
        type: 'ThrowingComp',
      },
      {
        components: { ThrowingComp },
      }
    )

    render(<ErrorView />)
    expect(screen.getByText('組件渲染錯誤')).toBeInTheDocument()
  })
})
