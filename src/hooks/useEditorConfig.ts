import { useSettingsStore } from '../store/settingsStore';

export function useEditorConfig() {
  const { theme, fontSize, tabSize, wordWrap } = useSettingsStore();

  // Resolve Monaco theme:
  // - 'light' (Modern Slate Light) -> 'light'
  // - 'dark' (Editorial Dark) -> 'vs-dark'
  // - 'system' (Cream Vault - Original Default) -> 'vs-dark' (dark editor matches cream design)
  const resolvedTheme = theme === 'light' ? 'light' : 'vs-dark';

  return {
    theme: resolvedTheme,
    fontSize,
    tabSize,
    wordWrap,
  };
}
