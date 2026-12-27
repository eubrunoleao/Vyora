import { describe, expect, it } from 'vitest';
import { parseBackup } from './backup-format';

describe('parseBackup', () => {
  it('accepts a VYORA payload and preserves the data', () => {
    const text = JSON.stringify({
      app: 'vyora',
      version: 1,
      exportedAt: '2026-12-21T10:00:00.000Z',
      data: { profile: [{ id: 1, name: 'Ana' }], sessions: [] },
    });
    const parsed = parseBackup(text);
    expect(parsed.app).toBe('vyora');
    expect(parsed.data.profile).toHaveLength(1);
  });

  it('defaults missing version and exportedAt', () => {
    const parsed = parseBackup(JSON.stringify({ app: 'vyora', data: {} }));
    expect(parsed.version).toBe(1);
    expect(typeof parsed.exportedAt).toBe('string');
  });

  it('rejects invalid JSON', () => {
    expect(() => parseBackup('{oops')).toThrow('inválido');
  });

  it('rejects another app', () => {
    expect(() => parseBackup(JSON.stringify({ app: 'outro', data: {} }))).toThrow('inválido');
  });

  it('rejects a payload without data', () => {
    expect(() => parseBackup(JSON.stringify({ app: 'vyora' }))).toThrow('inválido');
  });

  it('rejects data that is an array', () => {
    expect(() => parseBackup(JSON.stringify({ app: 'vyora', data: [] }))).toThrow('inválido');
  });
});
