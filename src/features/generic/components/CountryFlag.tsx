import { Flag } from 'lucide-react';

const flags = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  query: '?url', import: 'default', eager: true, exhaustive: true,
});

export function CountryFlag({ code }: { code: string }) {
  const source = /^[A-Za-z]{2}$/.test(code) ? flags[`/node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`] : undefined;
  return source ? <img src={source} width={24} height={18} alt="" aria-hidden="true"
    className={`fi-${code.toLowerCase()} shrink-0 object-contain`} /> : <Flag size={20} aria-hidden="true" />;
}
