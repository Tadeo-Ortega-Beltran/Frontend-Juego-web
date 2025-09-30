// __tests__/FormularioUnirse.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import FormularioUnirse from './FormularioUnirse'
import { describe, expect, it, vi } from 'vitest'
import Api from '../services/Api'

vi.mock('../services/Api', () => ({
  default: { postData: vi.fn() }
}))

describe('FormularioUnirse', () => {
  const wsId = 'abc123'
  const gameId = 42

  it('envía los datos correctos al unirse a la partida', async () => {
    const mockSetPlayer = vi.fn()
    const mockSetScreen = vi.fn()

    const mockResponse = {
    
      player_id: 99,
      player_name: 'Juan',
      avatar: '/avatar/marple.png',
      game_id: gameId,
      cant_players: 3,
      max_players: 5,
      min_players: 2,
      host_id: 1
    }
    ;(Api.postData as any).mockResolvedValueOnce(mockResponse)

    render(
      <FormularioUnirse
        wsId={wsId}
        gameId={gameId}
        setPlayer={mockSetPlayer}
        setScreen={mockSetScreen}
      />
    )

    fireEvent.change(screen.getByLabelText(/nombre/i), { target: { value: 'Juan' } })
    fireEvent.change(screen.getByLabelText(/fecha de nacimiento/i), { target: { value: '2000-01-01' } })

    const avatars = screen.getAllByRole('img', { name: /avatar/i })
    fireEvent.click(avatars[1])

    // Enviar formulario
    fireEvent.submit(screen.getByTestId('form-unirse'))

    await waitFor(() => {
      expect(Api.postData).toHaveBeenCalledTimes(1)
      const [endpoint, payload] = (Api.postData as any).mock.calls[0]
      expect(endpoint).toBe(`unirse_partida/${gameId}/${wsId}`)
      expect(payload.name).toBe('Juan')
      expect(payload.avatar).toContain('.png')

      expect(mockSetPlayer).toHaveBeenCalledWith({
        player_id: 99,
        name: 'Juan',
        avatar: '/avatar/marple.png'
      })
      expect(mockSetScreen).toHaveBeenCalledWith('lobby')
    })
  })
})
