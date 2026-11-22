import Editor from '@monaco-editor/react';
import { VAULT_TO_MONACO, type VaultLanguage } from '../../vault/utils/language';
import { detectLanguage } from '../utils/importUtils';
import { useEditorConfig } from '../../../hooks/useEditorConfig';

interface ImportCodeEditorProps {
  code: string;
  onChange: (value: string) => void;
}

export function ImportCodeEditor({ code, onChange }: ImportCodeEditorProps) {
  const detectedLanguage = detectLanguage(code) as VaultLanguage;
  const monacoLanguage = VAULT_TO_MONACO[detectedLanguage] || 'cpp';
  const editorConfig = useEditorConfig();

  return (
    <div className="form-group">
      <label className="form-label">Solution Code</label>
      <div className="import-editor-container" style={{ border: '1px solid var(--color-border)', background: editorConfig.theme === 'vs-dark' ? '#1e1e1e' : '#fffffe' }}>
        <Editor
          height="500px"
          language={monacoLanguage}
          theme={editorConfig.theme}
          value={code}
          onChange={(value) => onChange(value ?? '')}
          options={{
            minimap: { enabled: false },
            fontSize: editorConfig.fontSize,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: editorConfig.wordWrap,
            wrappingStrategy: 'advanced',
            tabSize: editorConfig.tabSize,
            insertSpaces: true,
            padding: { top: 12, bottom: 12 },
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
              alwaysConsumeMouseWheel: false,
            },
            automaticLayout: true,
            fixedOverflowWidgets: true,
          }}
        />
      </div>
    </div>
  );
}
