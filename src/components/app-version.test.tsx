import { render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it } from 'vitest'
import { createAppI18n } from '../i18n'
import { AppVersion } from './app-version'

const release = { version: '1.0.89', date: '2027-01-02' }

describe('app version in the menu', () => {
  it.each([
    ['en', 'Version 1.0.89', 'January 2, 2027'],
    ['uk', 'Версія 1.0.89', '2 січня 2027 р.'],
    ['ru', 'Версия 1.0.89', '2 января 2027 г.'],
  ] as const)('shows the number and the day in %s', (language, number, day) => {
    render(
      <I18nextProvider i18n={createAppI18n(language)}>
        <AppVersion release={release} />
      </I18nextProvider>,
    )
    expect(screen.getByText(number)).toBeInTheDocument()
    expect(screen.getByText(day)).toHaveAttribute('datetime', '2027-01-02')
  })
  it('has no day in a local build', () => {
    render(
      <I18nextProvider i18n={createAppI18n('en')}>
        <AppVersion />
      </I18nextProvider>,
    )
    expect(screen.getByText(/^Version \d+\.\d+-dev$/)).toBeInTheDocument()
    expect(document.querySelector('time')).toBeNull()
  })
})
