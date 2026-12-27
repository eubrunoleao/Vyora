/** Formato do backup do VYORA (arquivo JSON e Google Drive). */

export interface BackupPayload {
  app: 'vyora';
  version: number;
  exportedAt: string;
  data: Record<string, unknown[]>;
}

/**
 * Valida o conteúdo antes de qualquer escrita no banco.
 * Um backup precisa se identificar como VYORA e conter o objeto `data`.
 */
export function parseBackup(text: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Arquivo de backup inválido.');
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as { app?: unknown }).app !== 'vyora' ||
    typeof (parsed as { data?: unknown }).data !== 'object' ||
    (parsed as { data?: unknown }).data === null ||
    Array.isArray((parsed as { data?: unknown }).data)
  ) {
    throw new Error('Arquivo de backup inválido.');
  }
  const candidate = parsed as BackupPayload;
  return {
    app: 'vyora',
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    data: candidate.data,
  };
}
