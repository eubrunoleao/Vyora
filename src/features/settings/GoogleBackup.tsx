import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import type { AppSettings } from '../../db/types';
import { todayISO } from '../../lib/date';
import { restoreBackup, exportBackup } from '../../db/backup';
import {
  downloadDriveBackup,
  fetchGoogleEmail,
  isGoogleConfigured,
  isTokenValid,
  listDriveBackups,
  requestGoogleToken,
  revokeGoogleToken,
  uploadBackupToDrive,
  type DriveBackupFile,
  type GoogleToken,
} from '../../lib/google';
import { Badge, Button, Field, Input } from '../../components/ui/primitives';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Falha inesperada na conta Google.';
}

function formatFileDate(value?: string): string {
  if (!value) return 'data desconhecida';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}

/**
 * Conexão com a conta Google do próprio usuário, usada apenas para backup.
 *
 * - Não cria conta no VYORA, não usa senha nem link mágico.
 * - Não envia dados para servidores do VYORA: o backup vai para a pasta privada
 *   do app no Google Drive da conta conectada.
 * - Em modo `compact`, mostra só o status e a conexão (sem backup/restauração).
 */
export function GoogleAccountConnect({
  settings,
  onUpdate,
  compact = false,
}: {
  settings: AppSettings | undefined;
  onUpdate: (patch: Partial<AppSettings>) => Promise<void>;
  compact?: boolean;
}) {
  const toast = useToast();
  const savedClientId = settings?.googleClientId ?? '';
  const [clientId, setClientId] = useState(savedClientId);
  const [editingClientId, setEditingClientId] = useState(false);
  const [token, setToken] = useState<GoogleToken | null>(null);
  const [busy, setBusy] = useState<'connect' | 'backup' | 'restore' | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [files, setFiles] = useState<DriveBackupFile[]>([]);
  const [restoreTarget, setRestoreTarget] = useState<DriveBackupFile | null>(null);

  // Mantém o campo sincronizado se as configurações chegarem depois da montagem.
  useEffect(() => {
    setClientId(savedClientId);
  }, [savedClientId]);

  const email = settings?.googleEmail ?? '';
  const configured = isGoogleConfigured(clientId);
  const connected = Boolean(email);
  const tokenReady = isTokenValid(token);
  const showClientId = !configured || editingClientId;

  const connect = async () => {
    if (!configured) {
      toast('Informe um OAuth Client ID válido do Google.', 'error');
      return;
    }
    setBusy('connect');
    try {
      const fresh = await requestGoogleToken(clientId);
      const accountEmail = await fetchGoogleEmail(fresh);
      setToken(fresh);
      setEditingClientId(false);
      await onUpdate({ googleClientId: clientId.trim(), googleEmail: accountEmail });
      toast(`Conectado como ${accountEmail}.`);
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  const backupNow = async () => {
    if (!token || !tokenReady) {
      toast('Conecte novamente com o Google antes de fazer o backup.', 'error');
      return;
    }
    setBusy('backup');
    try {
      const content = await exportBackup();
      const file = await uploadBackupToDrive(token, `vyora-backup-${todayISO()}.json`, content);
      toast(`Backup salvo na conta Google: ${file.name}.`);
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  const openRestore = async () => {
    if (!token || !tokenReady) {
      toast('Conecte novamente com o Google antes de restaurar.', 'error');
      return;
    }
    setRestoreOpen(true);
    setBusy('restore');
    try {
      setFiles(await listDriveBackups(token));
    } catch (error) {
      toast(errorMessage(error), 'error');
      setRestoreOpen(false);
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (!token || !restoreTarget) return;
    setBusy('restore');
    try {
      const content = await downloadDriveBackup(token, restoreTarget.id);
      await restoreBackup(content);
      setRestoreTarget(null);
      setRestoreOpen(false);
      toast('Backup restaurado. Recarregando…');
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  const disconnect = async () => {
    if (token) revokeGoogleToken(token);
    setToken(null);
    await onUpdate({ googleEmail: '' });
    toast('Conta Google desconectada neste dispositivo.', 'info');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3">
        <Cloud size={16} className="shrink-0 text-primary-soft" />
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">
          {connected ? email : 'Nenhuma conta conectada'}
        </span>
        <Badge tone={connected ? 'green' : 'neutral'}>{connected ? 'Conectado' : 'Não conectado'}</Badge>
      </div>

      <div className="flex items-start gap-2.5 text-[10.5px] leading-relaxed text-muted/80">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-300" />
        <span>
          Usado apenas para backup na sua conta Google. O VYORA não envia seus dados para servidores próprios.
        </span>
      </div>

      {showClientId && (
        <Field
          label="OAuth Client ID do Google"
          htmlFor="google-client-id"
          hint="Criado por você no Google Cloud Console (tipo “Web application”). É público, não é segredo."
        >
          <div className="flex gap-2">
            <Input
              id="google-client-id"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              placeholder="000000000000-xxxxxxxx.apps.googleusercontent.com"
              autoComplete="off"
              spellCheck={false}
            />
            {configured && (
              <Button variant="ghost" onClick={() => setEditingClientId(false)}>
                Cancelar
              </Button>
            )}
          </div>
        </Field>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={connected ? 'secondary' : 'primary'}
          size={compact ? 'sm' : 'md'}
          loading={busy === 'connect'}
          disabled={!configured}
          onClick={() => void connect()}
        >
          {connected ? 'Reconectar' : 'Conectar'}
        </Button>
        {connected && (
          <Button variant="ghost" size={compact ? 'sm' : 'md'} onClick={() => void disconnect()}>
            <LogOut size={14} /> Desconectar
          </Button>
        )}
        {configured && !editingClientId && (
          <Button variant="ghost" size="sm" onClick={() => setEditingClientId(true)}>
            Trocar Client ID
          </Button>
        )}
      </div>

      {!compact && (
        <>
          {connected && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={tokenReady ? 'green' : 'amber'}>
                <Cloud size={10} /> {tokenReady ? 'Sessão Google ativa' : 'Sessão expirada'}
              </Badge>
              <span className="text-[10.5px] text-muted">
                A sessão do Google fica só na memória deste dispositivo.
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" loading={busy === 'backup'} disabled={!tokenReady} onClick={() => void backupNow()}>
              <CloudUpload size={14} /> Backup agora
            </Button>
            <Button variant="secondary" loading={busy === 'restore'} disabled={!tokenReady} onClick={() => void openRestore()}>
              <CloudDownload size={14} /> Restaurar do Google
            </Button>
          </div>

          <p className="text-[10.5px] leading-relaxed text-muted/70">
            Apagar os dados do dispositivo não apaga o backup no Google. Depois de apagar, reconecte e use
            “Restaurar do Google”. O VYORA não apaga nem sobrescreve seus backups automaticamente.
          </p>

          <p className="flex items-center gap-1.5 text-[10px] text-muted/60">
            <ExternalLink size={10} /> Configuração do Client ID: Google Cloud Console → APIs e serviços.
          </p>
        </>
      )}

      {compact && (
        <p className="text-[10.5px] leading-relaxed text-muted/70">
          Você pode conectar, reconectar ou desconectar depois em Settings.
        </p>
      )}

      {!configured && (
        <p className="text-[10.5px] leading-relaxed text-muted/70">
          Sem Client ID, a integração fica desativada e o backup JSON local continua funcionando.
        </p>
      )}

      {!compact && (
        <>
          <Modal
            open={restoreOpen}
            onClose={() => setRestoreOpen(false)}
            title="Backups na sua conta Google"
            description="Escolha um backup para substituir os dados deste dispositivo."
            size="lg"
          >
            {files.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted">
                {busy === 'restore' ? 'Buscando backups…' : 'Nenhum backup encontrado nesta conta.'}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] text-ink">{file.name}</p>
                      <p className="text-[10px] text-muted">
                        {formatFileDate(file.modifiedTime)}
                        {file.size ? ` · ${Math.max(1, Math.round(Number(file.size) / 1024))} KB` : ''}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setRestoreTarget(file)}>
                      Restaurar
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Modal>

          <Modal
            open={restoreTarget !== null}
            onClose={() => setRestoreTarget(null)}
            title="Substituir os dados deste dispositivo?"
            description={`O backup “${restoreTarget?.name ?? ''}” vai substituir perfil, avaliações, treinos e histórico locais.`}
          >
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRestoreTarget(null)}>
                Cancelar
              </Button>
              <Button loading={busy === 'restore'} onClick={() => void restore()}>
                Restaurar
              </Button>
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}
