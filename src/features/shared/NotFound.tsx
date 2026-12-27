import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../../components/ui/primitives';

export function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary-soft">
        <Compass size={20} />
      </div>
      <div>
        <h1 className="text-lg font-semibold text-ink">Página não encontrada</h1>
        <p className="mt-1 text-sm text-muted">O endereço acessado não existe no VYORA.</p>
      </div>
      <Link to="/">
        <Button variant="secondary">Voltar ao Overview</Button>
      </Link>
    </div>
  );
}
