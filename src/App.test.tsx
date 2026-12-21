import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App NURI', () => {
  it('abre na tela Hoje com a missão do dia', () => {
    render(<App />)
    expect(screen.getAllByText('NURI').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /começar agora/i })).toBeTruthy()
    expect(screen.getByText(/missão do dia/i)).toBeTruthy()
  })

  it('inicia a missão e mostra o primeiro exercício', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /começar agora/i }))
    expect(screen.getByText(/exercício 1 de 5/i)).toBeTruthy()
  })

  it('navega para Hangul Lab e Trilhas', () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: /hangul/i })[0])
    expect(screen.getByText(/sem mistério/i)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /trilhas/i })[0])
    expect(screen.getByText(/situações reais/i)).toBeTruthy()
  })
})
