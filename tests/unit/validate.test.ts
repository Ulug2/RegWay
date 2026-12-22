import { describe, expect, it } from 'vitest'
import { emailProblem } from '../../src/lib/validate'

describe('emailProblem', () => {
  it('accepts ordinary addresses', () => {
    expect(emailProblem('jane@firm.com')).toBeNull()
    expect(emailProblem('  jane.doe+alerts@mail.firm.co.uk ')).toBeNull()
  })
  it('says what is missing', () => {
    expect(emailProblem('')).toMatch(/Enter your email/)
    expect(emailProblem('jane.firm.com')).toMatch(/needs an @/)
    expect(emailProblem('@firm.com')).toMatch(/before the @/)
    expect(emailProblem('jane@')).toMatch(/after the @/)
    expect(emailProblem('jane@firm')).toMatch(/“firm” should look like firm.com/)
    expect(emailProblem('jane@@firm.com')).toMatch(/only one @/)
    expect(emailProblem('jane doe@firm.com')).toMatch(/no spaces/)
  })
})
