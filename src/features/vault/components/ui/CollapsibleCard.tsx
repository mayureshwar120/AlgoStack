import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

interface CollapsibleCardProps {
  id?: string;
  title: string;
  triggerLabel: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
  sectionNumber?: number;
}

export function CollapsibleCard({
  id,
  title,
  triggerLabel,
  isOpen,
  onToggle,
  children,
  sectionNumber,
}: CollapsibleCardProps) {
  return (
    <article id={id} className="vault-section-card vault-section-anchor">
      <div className="vault-section-header">
        {sectionNumber ? <span className="vault-section-index">{sectionNumber}</span> : null}
        <div>
          <h2>{title}</h2>
        </div>
      </div>

      <button type="button" className="vault-expand-trigger" onClick={onToggle} aria-expanded={isOpen}>
        <span>{isOpen ? `Hide ${title}` : triggerLabel}</span>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.22 }}>
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            className="vault-collapsible-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
          >
            <div className="vault-collapsible-inner">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </article>
  );
}
