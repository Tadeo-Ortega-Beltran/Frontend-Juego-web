// __tests__/FormularioCrearPartida.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import FormularioCrearPartida from './FormularioCrearPartida'
import Api from '../services/Api'   // ajustá la ruta según tu proyecto
import { describe, expect, it, vi } from 'vitest'


vi.mock('../services/Api', () => ({
  default: { postData: vi.fn().mockResolvedValue({ game_id: 1 }) }
}))

describe('FormularioCrearPartida', () => {
  const wsId = 'abc123';
  const mockSetGameId = vi.fn();
  const mockSetPlayer = vi.fn();
  const mockSetScreen = vi.fn();
  window.alert = vi.fn()

  it('envía los datos correctos al crear una partida', async () => {
    render(<FormularioCrearPartida wsId={wsId} setGameId={mockSetGameId} setPlayer={mockSetPlayer} setScreen={mockSetScreen}/>)

    fireEvent.change(screen.getByLabelText(/nombre/i), { target: { value: 'Juan' } })
    fireEvent.change(screen.getByLabelText(/fecha de nacimiento/i), { target: { value: '2000-01-01' } })

    const avatars = screen.getAllByRole('img', { name: /avatar/i })
    fireEvent.click(avatars[1])

    fireEvent.change(screen.getByLabelText(/mínimo de jugadores/i), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText(/máximo de jugadores/i), { target: { value: '5' } })

    fireEvent.submit(screen.getByTestId('form-partida'))

    await waitFor(() => {
      expect(Api.postData).toHaveBeenCalledTimes(1)
      const [endpoint, payload] = (Api.postData as any).mock.calls[0]
      expect(endpoint).toBe(`crear_partida/${wsId}`)
      expect(payload.game.min_players).toBe(3)
      expect(payload.game.max_players).toBe(5)
      expect(payload.player.name).toBe('Juan')
      expect(payload.player.avatar).toMatch(/marple.png$/)
    })
  })
})
