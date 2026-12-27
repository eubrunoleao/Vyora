import { Suspense, useEffect, useId, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Menu, WifiOff } from 'lucide-react';
import { NAV_ITEMS, PRIMARY_NAV, type NavItem } from './nav';
import { cn } from '../lib/cn';
import { initials } from '../lib/text';
import { useProfile } from '../features/shared/queries';
import { Modal } from '../components/ui/Modal';
import { PageLoader } from '../components/ui/primitives';

export function Logo({ compact = false }: { compact?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#251D3A] to-[#120E1C] shadow-glow ring-1 ring-inset ring-white/[0.07]">
        <svg width="19" height="19" viewBox="0 0 64 64" fill="none" aria-hidden>
          <path
            d="M21 22 L32 43 L43 22"
            stroke={`url(#${id})`}
            strokeWidth="5.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#A58BEE" />
              <stop offset="1" stopColor="#EDE8FA" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {!compact && (
        <div>
          <p className="text-[15px] font-semibold leading-none tracking-[0.26em] text-ink">VYORA</p>
          <p className="mt-1 text-[9px] uppercase leading-none tracking-[0.2em] text-muted">build your balance</p>
        </div>
      )}
    </div>
  );
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent font-semibold text-white ring-1 ring-inset ring-white/15',
        size === 'sm' && 'h-7 w-7 text-[10px]',
        size === 'md' && 'h-8 w-8 text-[11px]',
        size === 'lg' && 'h-12 w-12 text-sm',
      )}
    >
      {initials(name)}
    </span>
  );
}

function NavRow({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200',
          isActive
            ? 'bg-primary/10 text-ink'
            : 'text-muted hover:bg-card hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={17}
            strokeWidth={isActive ? 2.1 : 1.8}
            className={cn('transition-colors', isActive ? 'text-primary-soft' : 'text-muted group-hover:text-ink')}
          />
          <span>{item.label}</span>
          {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-soft" />}
        </>
      )}
    </NavLink>
  );
}

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);
  return online;
}

export function Shell() {
  const profile = useProfile();
  const online = useOnline();
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh lg:pl-[264px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line/50 bg-surface/80 px-4 pb-5 pt-6 backdrop-blur-xl lg:flex">
        <div className="px-2">
          <Logo />
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto">
          <p className="mb-1 px-3 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted/60">Sistema</p>
          {NAV_ITEMS.map((item) => (
            <NavRow key={item.to} item={item} />
          ))}
        </nav>

        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="mt-4 flex items-center gap-3 rounded-xl border border-line/70 bg-white/[0.02] p-2.5 text-left transition hover:border-primary/30 hover:bg-white/[0.04]"
        >
          <Avatar name={profile?.name ?? 'Visitante'} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-ink">{profile?.name ?? 'Seu perfil'}</span>
            <span className="block truncate text-[10px] text-muted">Perfil local · v1.0</span>
          </span>
          <ChevronRight size={14} className="text-muted" />
        </button>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 border-b border-line/50 bg-bg/90 backdrop-blur-xl safe-t lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Logo />
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Configurações"
            className="rounded-full transition active:scale-95"
          >
            <Avatar name={profile?.name ?? 'Visitante'} />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-nav pt-4 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
        {!online && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3.5 py-2.5 text-[11.5px] text-amber-200">
            <WifiOff size={14} className="shrink-0" />
            Você está offline. Os dados salvos neste dispositivo continuam disponíveis; nada foi sincronizado.
          </div>
        )}
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/50 bg-surface/95 backdrop-blur-xl safe-b lg:hidden">
        <div className="grid grid-cols-5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative flex flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[9.5px] font-medium transition-colors',
                    isActive ? 'text-primary-soft' : 'text-muted',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'absolute top-0 h-[2px] w-7 rounded-full transition-opacity',
                        isActive ? 'bg-primary-soft opacity-100' : 'opacity-0',
                      )}
                    />
                    <Icon size={19} strokeWidth={isActive ? 2.2 : 1.7} />
                    {item.label}
                  </>
                )}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[9.5px] font-medium text-muted transition-colors hover:text-ink hover:bg-card"
          >
            <Menu size={19} strokeWidth={1.7} />
            Mais
          </button>
        </div>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Todos os módulos" size="sm">
        <div className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavRow key={item.to} item={item} onNavigate={() => setMoreOpen(false)} />
          ))}
        </div>
      </Modal>
    </div>
  );
}
