interface ProblemUrlInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function ProblemUrlInput({ value, onChange, error }: ProblemUrlInputProps) {
  return (
    <div className="form-group">
      <label htmlFor="problem-url" className="form-label">
        Problem URL
      </label>
      <input
        id="problem-url"
        type="text"
        className={`form-input full-width ${error ? 'invalid' : ''}`}
        placeholder="https://leetcode.com/problems/two-sum/"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
