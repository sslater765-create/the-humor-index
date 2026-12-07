'use client';
import { useId } from 'react';
import { motion } from 'framer-motion';

interface Tab {
  id: string;
  label: string;
}

interface Props {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
}

export default function TabBar({ tabs, active, onChange }: Props) {
  // One shared pill per bar: it slides from the old tab to the new one, so the
  // switch reads as a move rather than two separate states.
  const pillId = useId();
  return (
    // Scrolls sideways on narrow phones instead of widening the page.
    <div className="flex gap-1 p-1 bg-brand-surface border border-brand-border rounded-xl w-fit max-w-full overflow-x-auto">
      {tabs.map(tab => {
        const on = active === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            aria-pressed={on}
            className={`relative shrink-0 whitespace-nowrap text-sm px-4 py-1.5 rounded-lg transition-colors ${
              on ? 'text-black font-medium' : 'text-brand-text-secondary hover:text-brand-text-primary'
            }`}
          >
            {on && (
              <motion.span
                layoutId={`tab-pill-${pillId}`}
                className="absolute inset-0 rounded-lg bg-brand-gold"
                transition={{ duration: 0.28, ease: [0.77, 0, 0.175, 1] }}
                aria-hidden="true"
              />
            )}
            <span className="relative">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
