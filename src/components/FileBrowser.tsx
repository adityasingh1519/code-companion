import { useState, useEffect } from 'react';
import { Folder, FileCode, ChevronRight, ChevronDown, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { fetchRepoTree, type RepoConfig, type TreeItem } from '@/lib/git-api';
import { cn } from '@/lib/utils';

interface FileBrowserProps {
  config: Omit<RepoConfig, 'filePath'>;
  onFileSelect: (filePath: string) => void;
  onBack: () => void;
}

interface TreeNodeProps {
  item: TreeItem;
  level: number;
  onSelect: (path: string) => void;
  config: Omit<RepoConfig, 'filePath'>;
}

function TreeNode({ item, level, onSelect, config }: TreeNodeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [children, setChildren] = useState<TreeItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const isFolder = item.type === 'dir';

  const handleClick = async () => {
    if (!isFolder) {
      onSelect(item.path);
      return;
    }

    if (isOpen) {
      setIsOpen(false);
      return;
    }

    if (children.length === 0) {
      setIsLoading(true);
      try {
        const items = await fetchRepoTree({ ...config, filePath: item.path });
        setChildren(items);
      } catch (error) {
        console.error('Failed to load folder:', error);
      }
      setIsLoading(false);
    }
    setIsOpen(true);
  };

  return (
    <div>
      <button
        onClick={handleClick}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
          "hover:bg-muted/50 text-left",
          !isFolder && "hover:text-primary"
        )}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
      >
        {isFolder ? (
          <>
            {isLoading ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
            ) : isOpen ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <Folder className="h-4 w-4 shrink-0 text-primary/70" />
          </>
        ) : (
          <>
            <span className="w-4" />
            <FileCode className="h-4 w-4 shrink-0 text-muted-foreground" />
          </>
        )}
        <span className="truncate font-mono text-xs">{item.name}</span>
      </button>
      
      {isOpen && children.length > 0 && (
        <div>
          {children.map((child) => (
            <TreeNode
              key={child.path}
              item={child}
              level={level + 1}
              onSelect={onSelect}
              config={config}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileBrowser({ config, onFileSelect, onBack }: FileBrowserProps) {
  const [items, setItems] = useState<TreeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRoot = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const rootItems = await fetchRepoTree({ ...config, filePath: '' });
      setItems(rootItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load repository');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadRoot();
  }, [config.owner, config.repo, config.branch]);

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
            ← Back
          </Button>
          
          <div className="h-5 w-px bg-border" />
          
          <div className="flex items-center gap-2 text-sm">
            <Folder className="h-4 w-4 text-primary" />
            <span className="font-medium">{config.owner}/{config.repo}</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {config.branch}
            </span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={loadRoot}
          disabled={isLoading}
          className="gap-2"
        >
          <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-hidden p-4">
        <div className="mx-auto h-full max-w-2xl">
          <div className="mb-4">
            <h2 className="text-lg font-medium">Select a file to edit</h2>
            <p className="text-sm text-muted-foreground">
              Click on a file to open it in the editor
            </p>
          </div>

          {error ? (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <ScrollArea className="h-[calc(100vh-200px)] rounded-lg border border-border bg-card/50">
              <div className="p-2">
                {items.map((item) => (
                  <TreeNode
                    key={item.path}
                    item={item}
                    level={0}
                    onSelect={onFileSelect}
                    config={config}
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </main>
    </div>
  );
}
