import React from 'react';
import MonacoEditor from '@monaco-editor/react';
import { VaultLanguage, VAULT_TO_MONACO } from '../../vault/utils/language';
import { useEditorConfig } from '../../../hooks/useEditorConfig';

interface EditorProps {
  language: VaultLanguage;
  code: string;
  onChange: (value: string) => void;
}

export const Editor: React.FC<EditorProps> = ({
  language,
  code,
  onChange,
}) => {
  const monacoLanguage = VAULT_TO_MONACO[language] || 'cpp';
  const editorConfig = useEditorConfig();

  return (
    <div style={{
      width: '100%',
      height: '480px',
      border: '1px solid var(--color-border)',
      borderTop: 'none',
      background: editorConfig.theme === 'vs-dark' ? '#1e1e1e' : '#fffffe'
    }}>
      <MonacoEditor
        height="100%"
        width="100%"
        language={monacoLanguage}
        theme={editorConfig.theme}
        value={code}
        onChange={(val) => onChange(val ?? '')}
        options={{
          minimap: { enabled: false },
          fontSize: editorConfig.fontSize,
          fontFamily: 'JetBrains Mono, Courier New, monospace',
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          wordWrap: editorConfig.wordWrap,
          wrappingStrategy: 'advanced',
          tabSize: editorConfig.tabSize,
          insertSpaces: true,
          autoIndent: 'advanced',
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
  );
};
