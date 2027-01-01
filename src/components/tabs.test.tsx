import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { Tabs } from './tabs'

const names = ['First', 'Second', 'Third']
function Example({ tabs = names, start = '' }) {
  const [open, setOpen] = useState(start)
  return (
    <Tabs
      label="Views"
      open={open}
      onOpen={setOpen}
      tabs={tabs.map((name) => ({
        id: name,
        label: name,
        content: <p>{name} view</p>,
      }))}
    />
  )
}
const selected = () => screen.getByRole('tab', { selected: true })

it('shows one view at a time', async () => {
  render(<Example />)
  expect(selected()).toHaveTextContent('First')
  expect(screen.getByRole('tabpanel', { name: 'First' })).toHaveTextContent(
    'First view',
  )
  await userEvent.click(screen.getByRole('tab', { name: 'Third' }))
  expect(selected()).toHaveTextContent('Third')
  expect(screen.getByRole('tabpanel', { name: 'Third' })).toBeVisible()
  expect(screen.queryByText('First view')).toBeNull()
})
it('moves with the arrow keys and has one stop for the Tab key', async () => {
  render(<Example start="Second" />)
  await userEvent.tab()
  expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus()
  for (const [key, name] of [
    ['ArrowRight', 'Third'],
    ['ArrowRight', 'First'],
    ['ArrowLeft', 'Third'],
    ['Home', 'First'],
    ['End', 'Third'],
    ['a', 'Third'],
  ]) {
    await userEvent.keyboard(`{${key}}`)
    expect(selected()).toHaveTextContent(name!)
    expect(selected()).toHaveFocus()
  }
  await userEvent.tab()
  expect(screen.getByRole('tabpanel')).toHaveFocus()
})
it('opens the first view when the chosen one is not there', () => {
  render(<Example start="Removed" />)
  expect(selected()).toHaveTextContent('First')
})
it('names a single view without a choice', () => {
  render(<Example tabs={['Only']} />)
  expect(screen.getByRole('heading', { name: 'Only' })).toBeVisible()
  expect(screen.getByText('Only view')).toBeVisible()
  expect(screen.queryByRole('tab')).toBeNull()
})
