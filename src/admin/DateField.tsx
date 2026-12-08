import { CalendarDays } from 'lucide-react';
import { formatDateInput, parseDateInput } from '../lib/catalog';

type DateFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function DateField({ id, label, value, onChange }: DateFieldProps) {
  return <div className="admin-field">
    <label htmlFor={id}>{label}</label>
    <div className="admin-date-input">
      <input id={id} required type="text" placeholder="DD/MM/AAAA" maxLength={10}
        pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" title="Informe a data no formato dia/mês/ano (DD/MM/AAAA)."
        value={value} onChange={event => onChange(event.target.value)} />
      <span className="admin-date-picker">
        <CalendarDays size={17} aria-hidden="true" />
        <input type="date" aria-label={`Selecionar ${label.toLowerCase()} no calendário`}
          value={parseDateInput(value) ?? ''} onChange={event => onChange(formatDateInput(event.target.value))} />
      </span>
    </div>
  </div>;
}
