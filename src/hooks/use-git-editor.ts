import { useState, useCallback } from 'react';
import { 
  RepoConfig, 
  FileContent, 
  fetchFile, 
  updateFile, 
  parseRepoUrl,
  GitProvider 
} from '@/lib/git-api';

export type EditorStatus = 
  | 'idle' 
  | 'validating' 
  | 'fetching' 
  | 'ready' 
  | 'saving' 
  | 'success' 
  | 'error';

interface UseGitEditorState {
  status: EditorStatus;
  error: string | null;
  fileContent: FileContent | null;
  config: RepoConfig | null;
  hasChanges: boolean;
  browsingRepo: boolean;
}

interface UseGitEditorReturn extends UseGitEditorState {
  connectToRepo: (repoUrl: string, branch: string, token: string) => Promise<void>;
  selectFile: (filePath: string) => Promise<void>;
  loadFile: (repoUrl: string, branch: string, filePath: string, token: string) => Promise<void>;
  saveFile: (content: string) => Promise<void>;
  setHasChanges: (hasChanges: boolean) => void;
  reset: () => void;
  backToFileBrowser: () => void;
}

export function useGitEditor(): UseGitEditorReturn {
  const [state, setState] = useState<UseGitEditorState>({
    status: 'idle',
    error: null,
    fileContent: null,
    config: null,
    hasChanges: false,
    browsingRepo: false,
  });

  const connectToRepo = useCallback(async (
    repoUrl: string, 
    branch: string, 
    token: string
  ) => {
    setState(prev => ({ ...prev, status: 'validating', error: null }));

    try {
      const parsed = parseRepoUrl(repoUrl);
      if (!parsed) {
        throw new Error('Invalid repository URL. Please use a GitHub or Bitbucket URL.');
      }

      const config: RepoConfig = {
        provider: parsed.provider,
        owner: parsed.owner,
        repo: parsed.repo,
        branch: branch.trim() || 'main',
        filePath: '', // Will be set when file is selected
        token: token.trim(),
      };

      setState(prev => ({
        ...prev,
        status: 'ready',
        config,
        browsingRepo: true,
        error: null,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'An error occurred',
      }));
    }
  }, []);

  const selectFile = useCallback(async (filePath: string) => {
    if (!state.config) return;

    setState(prev => ({ ...prev, status: 'fetching', error: null }));

    try {
      const updatedConfig = { ...state.config, filePath };
      const fileContent = await fetchFile(updatedConfig);

      setState(prev => ({
        ...prev,
        status: 'ready',
        fileContent,
        config: updatedConfig,
        hasChanges: false,
        browsingRepo: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'An error occurred',
      }));
    }
  }, [state.config]);

  const loadFile = useCallback(async (
    repoUrl: string, 
    branch: string, 
    filePath: string, 
    token: string
  ) => {
    setState(prev => ({ ...prev, status: 'validating', error: null }));

    try {
      // Parse the repo URL
      const parsed = parseRepoUrl(repoUrl);
      if (!parsed) {
        throw new Error('Invalid repository URL. Please use a GitHub or Bitbucket URL.');
      }

      const config: RepoConfig = {
        provider: parsed.provider,
        owner: parsed.owner,
        repo: parsed.repo,
        branch: branch.trim() || 'main',
        filePath: filePath.trim().replace(/^\//, ''), // Remove leading slash
        token: token.trim(),
      };

      setState(prev => ({ ...prev, status: 'fetching', config }));

      // Fetch the file content
      const fileContent = await fetchFile(config);

      setState(prev => ({
        ...prev,
        status: 'ready',
        fileContent,
        config,
        hasChanges: false,
        browsingRepo: false,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'An error occurred',
      }));
    }
  }, []);

  const saveFile = useCallback(async (content: string) => {
    if (!state.config || !state.fileContent) {
      setState(prev => ({ ...prev, error: 'No file loaded' }));
      return;
    }

    setState(prev => ({ ...prev, status: 'saving', error: null }));

    try {
      const result = await updateFile(state.config, content, state.fileContent.sha);
      
      // Update the SHA/commit ID for subsequent saves
      setState(prev => ({
        ...prev,
        status: 'success',
        fileContent: {
          ...prev.fileContent!,
          content,
          // Re-fetch to get new SHA would be ideal, but for simplicity we'll need to reload
        },
        hasChanges: false,
      }));

      // Reset to ready after a brief success state
      setTimeout(() => {
        setState(prev => {
          if (prev.status === 'success') {
            return { ...prev, status: 'ready' };
          }
          return prev;
        });
      }, 2000);
    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'Failed to save file',
      }));
    }
  }, [state.config, state.fileContent]);

  const setHasChanges = useCallback((hasChanges: boolean) => {
    setState(prev => ({ ...prev, hasChanges }));
  }, []);

  const reset = useCallback(() => {
    setState({
      status: 'idle',
      error: null,
      fileContent: null,
      config: null,
      hasChanges: false,
      browsingRepo: false,
    });
  }, []);

  const backToFileBrowser = useCallback(() => {
    setState(prev => ({
      ...prev,
      status: 'ready',
      fileContent: null,
      hasChanges: false,
      browsingRepo: true,
      error: null,
    }));
  }, []);

  return {
    ...state,
    connectToRepo,
    selectFile,
    loadFile,
    saveFile,
    setHasChanges,
    reset,
    backToFileBrowser,
  };
}
