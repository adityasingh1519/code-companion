import { useState } from 'react';
import { GitBranch, FileCode, Key, Link, Loader2, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface RepoAccessFormProps {
  onSubmit: (repoUrl: string, branch: string, token: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function RepoAccessForm({ onSubmit, isLoading, error }: RepoAccessFormProps) {
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [token, setToken] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(repoUrl, branch, token);
  };

  const isValid = repoUrl.trim() && token.trim();

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-lg animate-slide-up">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10">
            <FileCode className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-gradient">Git File Editor</span>
          </h1>
          <p className="mt-2 text-muted-foreground">
            Edit files directly in your GitHub or Bitbucket repositories
          </p>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Connect to Repository</CardTitle>
            <CardDescription>
              Enter your repository details to get started
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="repoUrl" className="flex items-center gap-2 text-sm">
                  <Link className="h-4 w-4 text-muted-foreground" />
                  Repository URL
                </Label>
                <Input
                  id="repoUrl"
                  type="url"
                  placeholder="https://github.com/owner/repo"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="font-mono text-sm"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">
                  Supports GitHub and Bitbucket URLs
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="branch" className="flex items-center gap-2 text-sm">
                  <GitBranch className="h-4 w-4 text-muted-foreground" />
                  Branch
                </Label>
                <Input
                  id="branch"
                  type="text"
                  placeholder="main"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="font-mono text-sm"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="token" className="flex items-center gap-2 text-sm">
                  <Key className="h-4 w-4 text-muted-foreground" />
                  Personal Access Token
                </Label>
                <Input
                  id="token"
                  type="password"
                  placeholder="ghp_xxxx or app password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="font-mono text-sm"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">
                  Token is never stored and only used for this session
                </p>
              </div>

              {error && (
                <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className={cn(
                  "w-full transition-all",
                  isValid && !isLoading && "glow-primary"
                )}
                disabled={!isValid || isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <FileCode className="mr-2 h-4 w-4" />
                    Open Editor
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Github className="h-4 w-4" />
            <span>GitHub</span>
          </div>
          <div className="h-1 w-1 rounded-full bg-muted-foreground/50" />
          <div className="flex items-center gap-1.5">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M.778 1.211a.768.768 0 00-.768.768v20.042a.768.768 0 00.768.768h22.444a.768.768 0 00.768-.768V1.979a.768.768 0 00-.768-.768H.778zM11.538 6.94c.35 0 .636.286.636.636v5.168l3.928-5.378a.636.636 0 011.028.752l-2.68 3.667 3.164 5.396a.636.636 0 01-1.092.64l-2.856-4.87-1.492 2.042v2.371a.636.636 0 01-1.272 0V7.576c0-.35.286-.636.636-.636z"/>
            </svg>
            <span>Bitbucket</span>
          </div>
        </div>
      </div>
    </div>
  );
}
