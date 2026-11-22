import { Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface PersonalNotesSectionProps {
  initialBody: string;
  onSave: (body: string) => Promise<void>;
}

function noteBodyToText(value: string) {
  if (!value) return '';

  const template = document.createElement('template');
  template.innerHTML = value;
  return template.content.textContent ?? '';
}

export function PersonalNotesSection({ initialBody, onSave }: PersonalNotesSectionProps) {
  const initialText = useMemo(() => noteBodyToText(initialBody), [initialBody]);
  const lastExternalBody = useRef(initialBody);
  const [body, setBody] = useState(initialText);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (initialBody === lastExternalBody.current) return;

    lastExternalBody.current = initialBody;
    const nextText = noteBodyToText(initialBody);
    setBody((currentBody) => (currentBody === nextText ? currentBody : nextText));
  }, [initialBody]);

  const persist = useCallback(async (nextBody: string) => {
    setStatus('saving');
    await onSave(nextBody);
    setStatus('saved');
    window.setTimeout(() => setStatus('idle'), 1400);
  }, [onSave]);

  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      if (body !== initialText) persist(body);
    }, 900);
    return () => window.clearTimeout(saveTimer.current);
  }, [body, initialText, persist]);

  async function handleSave() {
    window.clearTimeout(saveTimer.current);
    await persist(body);
  }

  return (
    <article id="vault-section-notes" className="vault-section-card vault-notes-section vault-section-anchor">
      <div className="vault-section-header">
        <span className="vault-section-index">7</span>
        <div>
          <p className="vault-section-eyebrow">Personal knowledge</p>
          <h2>My Notes</h2>
          <p className="vault-section-desc">
            Capture personal logic, mistakes, interview observations, and things to remember.
          </p>
        </div>
      </div>

      <div className="vault-notes-toolbar">
        <span className="vault-notes-status">
          {status === 'saving' ? 'Saving...' : status === 'saved' ? 'Saved' : 'Auto-save enabled'}
        </span>
        <button type="button" className="button secondary vault-notes-save" onClick={handleSave}>
          <Save size={15} />
          Save
        </button>
      </div>

      <textarea
        className="vault-notes-editor"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Always think about HashMap first when lookup speed matters."
      />
    </article>
  );
}
