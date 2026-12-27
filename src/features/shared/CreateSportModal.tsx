import { useState } from 'react';
import { useToast } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Field, Input, Select, Button } from '../../components/ui/primitives';
import type { SportCategory } from './sports';

interface CreateSportModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (data: { name: string; category: SportCategory }) => void;
}

export function CreateSportModal({ open, onClose, onCreate }: CreateSportModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SportCategory>('outra');
  const toast = useToast();

  const handleCreate = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast('Dê um nome ao esporte.', 'error');
      return;
    }
    onCreate({ name: trimmed, category });
    onClose();
    setName('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Criar meu esporte"
      description="Adicione uma modalidade não listada. Ela ficará disponível no seu perfil."
      size="sm"
    >
      <div className="space-y-4">
        <Field label="Nome do esporte" htmlFor="custom-sport-name">
          <Input
            id="custom-sport-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Futevôlei, Parkour, Slackline…"
            autoFocus
          />
        </Field>
        <Field label="Categoria">
          <Select id="custom-sport-category" value={category} onChange={(e) => setCategory(e.target.value as SportCategory)}>
            <option value="coletivo">Coletivo</option>
            <option value="individual">Individual</option>
            <option value="luta">Luta / Arte Marcial</option>
            <option value="outra">Outra</option>
          </Select>
        </Field>
        <div className="flex justify-end gap-2 mt-4 border-t border-line/60 pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleCreate}>
            Criar esporte
          </Button>
        </div>
      </div>
    </Modal>
  );
}
