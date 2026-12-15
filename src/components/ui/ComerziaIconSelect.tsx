import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface IconOption { value: string; label: string; icon?: ReactNode; }
interface Props {
  label: string; value: string; options: IconOption[]; onChange: (value: string) => void;
  disabled?: boolean; isRequired?: boolean; error?: string;
}

export function ComerziaIconSelect({ label, value, options, onChange, disabled, isRequired, error }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.find(option => option.value === value);
  const expanded = open && !disabled;
  useEffect(() => {
    if (!expanded) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [expanded]);
  useEffect(() => {
    if (expanded) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [expanded, active, id]);
  const choose = (index: number) => {
    const option = options[index];
    if (!option || disabled) return;
    onChange(option.value); setOpen(false); trigger.current?.focus();
  };
  const keyboard = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Tab') { setOpen(false); return; }
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); return; }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!options.length) return;
      const current = expanded ? active : Math.max(0, options.findIndex(option => option.value === value));
      setActive(event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
        : !expanded ? current : (current + (event.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length);
      setOpen(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && expanded) {
      event.preventDefault(); choose(active);
    } else if (event.key.length === 1 && /\p{L}/u.test(event.key)) {
      const index = options.findIndex(option => option.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));
      if (index >= 0) { event.preventDefault(); setActive(index); setOpen(true); }
    }
  };
  return <div ref={root} className="form-control w-full min-w-0 icon-select" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <label id={`${id}-label`} htmlFor={id} className="label py-1">
      <span className="label-text font-semibold flex gap-1">{label}{isRequired && <span className="text-error" aria-hidden="true">*</span>}</span>
    </label>
    <div className="relative">
      <button ref={trigger} id={id} type="button" role="combobox" aria-labelledby={`${id}-label`}
        aria-expanded={expanded} aria-controls={`${id}-list`} aria-haspopup="listbox" aria-required={isRequired || undefined}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        aria-activedescendant={expanded && options.length ? `${id}-option-${active}` : undefined}
        disabled={disabled} onKeyDown={keyboard} onClick={() => {
          setActive(Math.max(0, options.findIndex(option => option.value === value))); setOpen(!expanded);
        }} className="icon-select-trigger select select-bordered w-full flex items-center gap-3 text-left bg-base-100 px-4">
        {selected?.icon}<span className="flex-1 truncate">{selected?.label ?? 'Seleccione...'}</span><ChevronDown size={16} aria-hidden="true" />
      </button>
      {expanded && <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`}
        className="icon-select-menu absolute left-0 right-0 top-full mt-1 z-20 max-h-60 overflow-y-auto rounded-lg border border-base-300 bg-base-100 shadow-lg p-1">
        {options.map((option, index) => <li key={option.value} id={`${id}-option-${index}`} role="option"
          aria-selected={option.value === value} onPointerDown={event => event.preventDefault()}
          onMouseMove={() => setActive(index)} onClick={() => choose(index)}
          className={`icon-select-option flex items-center gap-3 px-3 py-3 rounded-md cursor-pointer ${active === index ? 'bg-base-200' : ''}`}>
          {option.icon}<span className="flex-1">{option.label}</span>{option.value === value && <Check size={16} aria-hidden="true" />}
        </li>)}
        {!options.length && <li className="p-3 text-sm opacity-60">No hay países disponibles</li>}
      </ul>}
    </div>
    {error && <span id={`${id}-error`} className="label-text-alt text-error text-xs pt-1">{error}</span>}
  </div>;
}
