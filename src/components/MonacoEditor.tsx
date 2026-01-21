import Editor, { OnMount, OnChange } from '@monaco-editor/react';
import { useCallback, useRef } from 'react';
import { Loader2 } from 'lucide-react';

interface MonacoEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
}

export function MonacoEditor({ value, language, onChange, readOnly = false }: MonacoEditorProps) {
  const editorRef = useRef<any>(null);

  const handleMount: OnMount = useCallback((editor, monaco) => {
    editorRef.current = editor;

    // Configure Monaco theme
    monaco.editor.defineTheme('git-editor-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6A9955' },
        { token: 'keyword', foreground: '569CD6' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'type', foreground: '4EC9B0' },
        { token: 'function', foreground: 'DCDCAA' },
        { token: 'variable', foreground: '9CDCFE' },
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#e6edf3',
        'editor.lineHighlightBackground': '#161b22',
        'editor.selectionBackground': '#264f78',
        'editorCursor.foreground': '#58a6ff',
        'editorLineNumber.foreground': '#484f58',
        'editorLineNumber.activeForeground': '#8b949e',
        'editor.inactiveSelectionBackground': '#264f7855',
        'editorIndentGuide.background': '#21262d',
        'editorIndentGuide.activeBackground': '#30363d',
        'editorGutter.background': '#0d1117',
        'scrollbar.shadow': '#0000',
        'scrollbarSlider.background': '#30363d80',
        'scrollbarSlider.hoverBackground': '#484f5899',
        'scrollbarSlider.activeBackground': '#6e7681',
      },
    });

    monaco.editor.setTheme('git-editor-dark');

    // Focus the editor
    editor.focus();
  }, []);

  const handleChange: OnChange = useCallback((value) => {
    if (onChange && value !== undefined) {
      onChange(value);
    }
  }, [onChange]);

  return (
    <div className="h-full w-full overflow-hidden rounded-md border border-editor-border bg-editor-bg">
      <Editor
        height="100%"
        language={language}
        value={value}
        theme="vs-dark"
        onMount={handleMount}
        onChange={handleChange}
        loading={
          <div className="flex h-full items-center justify-center bg-editor-bg">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }
        options={{
          readOnly,
          fontSize: 14,
          fontFamily: "'JetBrains Mono', monospace",
          fontLigatures: true,
          lineNumbers: 'on',
          renderLineHighlight: 'all',
          scrollBeyondLastLine: false,
          minimap: { enabled: true, scale: 1 },
          smoothScrolling: true,
          cursorSmoothCaretAnimation: 'on',
          cursorBlinking: 'smooth',
          automaticLayout: true,
          padding: { top: 16, bottom: 16 },
          wordWrap: 'off',
          tabSize: 2,
          insertSpaces: true,
          folding: true,
          foldingHighlight: true,
          bracketPairColorization: { enabled: true },
          guides: {
            bracketPairs: true,
            indentation: true,
          },
        }}
      />
    </div>
  );
}
