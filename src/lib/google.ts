/**
 * Integração opcional com a conta Google do usuário, apenas para backup.
 *
 * - O token é mantido em memória; nada é enviado a servidores do VYORA.
 * - O backup vai para a pasta privada do app (appDataFolder) no Google Drive
 *   da própria conta, acessível somente a este app.
 * - Requer um OAuth Client ID (tipo "Web application") criado pelo usuário no
 *   Google Cloud Console. Sem ele, a integração fica desativada.
 */

const GIS_SRC = 'https://accounts.google.com/gsi/client';
const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const SCOPE = 'openid email https://www.googleapis.com/auth/drive.appdata';

export interface GoogleToken {
  accessToken: string;
  expiresAt: number;
}

export interface DriveBackupFile {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken: (overrides?: { prompt?: string }) => void;
}

interface GoogleIdentity {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: TokenResponse) => void;
      }) => TokenClient;
      revoke: (token: string, done?: () => void) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Não foi possível carregar o Google.')));
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Não foi possível carregar o Google.'));
    document.head.appendChild(script);
  });
}

export function isGoogleConfigured(clientId?: string): boolean {
  return Boolean(clientId && clientId.trim().length > 10);
}

export function isTokenValid(token: GoogleToken | null): boolean {
  return token != null && token.expiresAt > Date.now() + 30_000;
}

/** Abre o consentimento do Google. Deve ser chamado a partir de um clique. */
export async function requestGoogleToken(clientId: string): Promise<GoogleToken> {
  await loadGis();
  const google = window.google;
  if (!google) throw new Error('Google Identity não disponível neste navegador.');
  return new Promise<GoogleToken>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || 'Autorização do Google não concluída.'));
          return;
        }
        resolve({
          accessToken: response.access_token,
          expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
        });
      },
    });
    client.requestAccessToken({ prompt: '' });
  });
}

export function revokeGoogleToken(token: GoogleToken): void {
  window.google?.accounts.oauth2.revoke(token.accessToken);
}

async function googleError(response: Response): Promise<Error> {
  if (response.status === 401) return new Error('Sessão do Google expirou. Conecte novamente.');
  let detail = '';
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    detail = body.error?.message ?? '';
  } catch {
    detail = '';
  }
  return new Error(detail || `Falha na conta Google (HTTP ${response.status}).`);
}

function authHeaders(token: GoogleToken): Record<string, string> {
  return { Authorization: `Bearer ${token.accessToken}` };
}

/** E-mail da conta conectada (para exibir e guardar em Settings). */
export async function fetchGoogleEmail(token: GoogleToken): Promise<string> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: authHeaders(token),
  });
  if (!response.ok) throw await googleError(response);
  const body = (await response.json()) as { email?: string };
  if (!body.email) throw new Error('A conta Google não retornou um e-mail.');
  return body.email;
}

export async function uploadBackupToDrive(
  token: GoogleToken,
  fileName: string,
  content: string,
): Promise<DriveBackupFile> {
  const boundary = 'vyora-drive-boundary';
  const metadata = JSON.stringify({ name: fileName, parents: ['appDataFolder'] });
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json',
    '',
    content,
    `--${boundary}--`,
    '',
  ].join('\r\n');

  const response = await fetch(`${UPLOAD}/files?uploadType=multipart&fields=id,name,modifiedTime`, {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!response.ok) throw await googleError(response);
  return (await response.json()) as DriveBackupFile;
}

export async function listDriveBackups(token: GoogleToken): Promise<DriveBackupFile[]> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    fields: 'files(id,name,modifiedTime,size)',
    orderBy: 'modifiedTime desc',
    pageSize: '20',
  });
  const response = await fetch(`${DRIVE}/files?${params.toString()}`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw await googleError(response);
  const body = (await response.json()) as { files?: DriveBackupFile[] };
  return body.files ?? [];
}

export async function downloadDriveBackup(token: GoogleToken, fileId: string): Promise<string> {
  const response = await fetch(`${DRIVE}/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw await googleError(response);
  return response.text();
}
