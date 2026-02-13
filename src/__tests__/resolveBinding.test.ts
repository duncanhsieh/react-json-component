import { resolveBinding } from '@/lib/resolveBinding'
import type { Bindings } from '@/lib/types'

const bindings: Bindings = {
  props: { name: 'Duncan' },
  state: { count: 5, user: { profile: { age: 18 } } },
  contexts: {},
  isPending: false,
}

describe('resolveBinding', () => {
  it('resolves exact binding value', () => {
    expect(resolveBinding('{{props.name}}', bindings)).toBe('Duncan')
  })

  it('resolves nested state path', () => {
    expect(resolveBinding('{{state.user.profile.age}}', bindings)).toBe(18)
  })

  it('resolves mixed string binding', () => {
    expect(resolveBinding('Count: {{state.count}}', bindings)).toBe('Count: 5')
  })

  it('returns empty string when path is missing', () => {
    expect(resolveBinding('{{state.notFound}}', bindings)).toBe('')
  })

  it('returns original non-string value', () => {
    expect(resolveBinding(123, bindings)).toBe(123)
  })
})
