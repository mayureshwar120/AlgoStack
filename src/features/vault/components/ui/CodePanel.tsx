import { VAULT_TO_MONACO, type VaultLanguage } from '../../utils/language';
import Editor from '@monaco-editor/react';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { LanguageBadge } from './LanguageBadge';
import { useEditorConfig } from '../../../../hooks/useEditorConfig';

interface CodePanelProps {
  code: string;
  language: VaultLanguage;
  readOnly?: boolean;
  height?: string;
  onChange?: (value: string) => void;
}

export function CodePanel({ code, language, readOnly = true, height = '360px', onChange }: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const editorConfig = useEditorConfig();

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="vault-code-panel">
      <div className="vault-code-toolbar">
        <LanguageBadge language={language} />
        <button type="button" className="button ghost vault-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </div>
      <div className="vault-code-editor-wrap">
        <Editor
          height={height}
          language={VAULT_TO_MONACO[language]}
          theme={editorConfig.theme}
          value={code}
          onChange={(value) => onChange?.(value ?? '')}
          options={{
            readOnly,
            minimap: { enabled: false },
            fontSize: editorConfig.fontSize,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: editorConfig.wordWrap,
            wrappingStrategy: 'advanced',
            tabSize: editorConfig.tabSize,
            insertSpaces: true,
            padding: { top: 12, bottom: 12 },
            renderLineHighlight: readOnly ? 'none' : 'line',
            scrollbar: { 
              verticalScrollbarSize: 8, 
              horizontalScrollbarSize: 8,
              alwaysConsumeMouseWheel: false 
            },
          }}
        />
      </div>
    </div>
  );
}
