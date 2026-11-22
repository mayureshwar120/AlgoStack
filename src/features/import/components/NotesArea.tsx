interface NotesAreaProps {
  value: string;
  onChange: (value: string) => void;
}

export function NotesArea({ value, onChange }: NotesAreaProps) {
  return (
    <div className="form-group">
      <label htmlFor="personal-notes" className="form-label">
        Personal Notes (Optional)
      </label>
      <textarea
        id="personal-notes"
        className="form-textarea full-width"
        placeholder="Add any thoughts, intuition, or things to remember about this solution..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
      />
    </div>
  );
}
