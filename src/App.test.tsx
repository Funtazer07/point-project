import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('the page shows the Point heading', () => {
  render(<App />)

  expect(screen.getByRole('heading', { level: 1, name: 'Point' })).toBeInTheDocument()
})

test('the page has a main area for screen readers', () => {
  render(<App />)

  expect(screen.getByRole('main')).toBeInTheDocument()
})
