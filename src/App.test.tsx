import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('shows the Point heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Point' })).toBeInTheDocument()
  })

  it('has a main landmark', () => {
    render(<App />)
    expect(screen.getByRole('main')).toBeInTheDocument()
  })
})
