import { db } from './db';
import { parseBackup, type BackupPayload } from '../lib/backup-format';

/**
 * Backup local completo (IndexedDB → JSON) e restauração transacional.
 * Usado tanto pelo arquivo baixado quanto pelo backup no Google Drive.
 */

export async function exportBackup(): Promise<string> {
  const data: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    data[table.name] = await table.toArray();
  }
  const payload: BackupPayload = {
    app: 'vyora',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Substitui todos os dados locais pelo conteúdo do backup.
 * Valida antes de limpar qualquer tabela; a escrita é uma transação única.
 */
export async function restoreBackup(text: string): Promise<void> {
  const parsed = parseBackup(text);
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
      const rows = parsed.data[table.name];
      if (Array.isArray(rows) && rows.length > 0) {
        await table.bulkPut(rows as never[]);
      }
    }
  });
}
