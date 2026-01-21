import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Save, Check, Loader2, FileCode, GitBranch, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MonacoEditor } from '@/components/MonacoEditor';
import { getLanguageFromPath, type RepoConfig } from '@/lib/git-api';
import { cn } from '@/lib/utils';
import type { EditorStatus } from '@/hooks/use-git-editor';

interface FileEditorViewProps {
  config: RepoConfig;
  initialContent: string;
  status: EditorStatus;
  onSave: (content: string) => Promise<void>;
  onBack: () => void;
  onContentChange: (hasChanges: boolean) => void;
}

export function FileEditorView({ 
  config, 
  initialContent, 
  status,
  onSave, 
  onBack,
  onContentChange,
}: FileEditorViewProps) {
  const [content, setContent] = useState(initialContent);
  const [hasChanges, setHasChanges] = useState(false);
  
  const language = getLanguageFromPath(config.filePath);
  const isSaving = status === 'saving';
  const isSuccess = status === 'success';
  const isError = status === 'error';

  useEffect(() => {
    setContent(initialContent);
    setHasChanges(false);
  }, [initialContent]);

  const handleChange = useCallback((value: string) => {
    setContent(value);
    const changed = value !== initialContent;
    setHasChanges(changed);
    onContentChange(changed);
  }, [initialContent, onContentChange]);

  const handleSave = async () => {
    await onSave(content);
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      if (hasChanges && !isSaving) {
        handleSave();
      }
    }
  }, [hasChanges, isSaving]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          
          <div className="h-5 w-px bg-border" />
          
          <div className="flex items-center gap-2 text-sm">
            <FileCode className="h-4 w-4 text-primary" />
            <span className="font-mono text-muted-foreground">{config.filePath}</span>
          </div>

          <div className="hidden items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground sm:flex">
            <GitBranch className="h-3 w-3" />
            {config.branch}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {hasChanges && (
            <span className="flex items-center gap-1.5 text-xs text-warning">
              <span className="h-2 w-2 animate-pulse rounded-full bg-warning" />
              Unsaved changes
            </span>
          )}
          
          <Button
            onClick={handleSave}
            disabled={!hasChanges || isSaving}
            className={cn(
              "gap-2 transition-all",
              hasChanges && !isSaving && "glow-success bg-accent hover:bg-accent/90",
              isSuccess && "bg-accent"
            )}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isSuccess ? (
              <>
                <Check className="h-4 w-4" />
                Pushed!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save & Push
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Status bar */}
      {isError && (
        <div className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" />
          Failed to save. Please try again.
        </div>
      )}

      {/* Editor */}
      <main className="flex-1 overflow-hidden p-4">
        <MonacoEditor
          value={content}
          language={language}
          onChange={handleChange}
          readOnly={isSaving}
        />
      </main>

      {/* Footer */}
      <footer className="flex h-8 shrink-0 items-center justify-between border-t border-border bg-card px-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="font-mono">{language}</span>
          <span>•</span>
          <span>{content.split('\n').length} lines</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">⌘S to save</span>
          <span>•</span>
          <span className="capitalize">{config.provider}</span>
        </div>
      </footer>
    </div>
  );
}
