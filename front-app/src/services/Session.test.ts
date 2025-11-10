import { describe, it, expect, beforeEach } from 'vitest';
import { loadSession, saveSession, clearSession, persistGameAndPlayer, persistScreen, persistWsId } from './Session';

describe('Session persistence utils', () => {
  beforeEach(() => {
    clearSession();
  });

  it('guarda y carga un patch simple', () => {
    saveSession({ gameId: 5 });
    const s = loadSession();
    expect(s.gameId).toBe(5);
  });

  it('hace merge incremental', () => {
    saveSession({ gameId: 10 });
    saveSession({ playerId: 99 });
    const s = loadSession();
    expect(s.gameId).toBe(10);
    expect(s.playerId).toBe(99);
  });

  it('persistGameAndPlayer guarda datos de jugador y partida', () => {
    persistGameAndPlayer(7, { player_id: 3, name: 'Alice', avatar: 'a.png' });
    const s = loadSession();
    expect(s.gameId).toBe(7);
    expect(s.playerId).toBe(3);
    expect(s.playerName).toBe('Alice');
  });

  it('persistScreen actualiza pantalla', () => {
    persistScreen('lobby');
    expect(loadSession().screen).toBe('lobby');
  });

  it('persistWsId guarda wsId', () => {
    persistWsId('abc-123');
    expect(loadSession().wsId).toBe('abc-123');
  });

  it('clearSession elimina datos', () => {
    saveSession({ gameId: 1, playerId: 2 });
    clearSession();
    expect(loadSession().gameId).toBeUndefined();
    expect(loadSession().playerId).toBeUndefined();
  });
});