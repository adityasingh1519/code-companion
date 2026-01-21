export type GitProvider = 'github' | 'bitbucket';

export interface RepoConfig {
  provider: GitProvider;
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  token: string;
}

export interface FileContent {
  content: string;
  sha?: string; // GitHub uses SHA for updates
  commitId?: string; // Bitbucket uses commit ID
  encoding: string;
}

export interface CommitResult {
  success: boolean;
  message: string;
  commitUrl?: string;
}

export interface TreeItem {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size?: number;
}

// Parse repository URL to extract owner and repo
export function parseRepoUrl(url: string): { owner: string; repo: string; provider: GitProvider } | null {
  // GitHub patterns
  const githubPatterns = [
    /github\.com[/:]([^/]+)\/([^/.]+)(?:\.git)?/,
    /github\.com\/([^/]+)\/([^/]+)/,
  ];

  // Bitbucket patterns
  const bitbucketPatterns = [
    /bitbucket\.org[/:]([^/]+)\/([^/.]+)(?:\.git)?/,
    /bitbucket\.org\/([^/]+)\/([^/]+)/,
  ];

  for (const pattern of githubPatterns) {
    const match = url.match(pattern);
    if (match) {
      return { owner: match[1], repo: match[2].replace('.git', ''), provider: 'github' };
    }
  }

  for (const pattern of bitbucketPatterns) {
    const match = url.match(pattern);
    if (match) {
      return { owner: match[1], repo: match[2].replace('.git', ''), provider: 'bitbucket' };
    }
  }

  return null;
}

// Fetch repository tree (files and folders)
export async function fetchRepoTree(config: Omit<RepoConfig, 'filePath'> & { filePath: string }): Promise<TreeItem[]> {
  if (config.provider === 'github') {
    return fetchGitHubTree(config);
  } else {
    return fetchBitbucketTree(config);
  }
}

async function fetchGitHubTree(config: Omit<RepoConfig, 'filePath'> & { filePath: string }): Promise<TreeItem[]> {
  const path = config.filePath ? `/${config.filePath}` : '';
  const url = `https://api.github.com/repos/${config.owner}/${config.repo}/contents${path}?ref=${config.branch}`;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${config.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Failed to fetch directory: ${response.status}`);
  }

  const data = await response.json();
  
  if (!Array.isArray(data)) {
    throw new Error('Path does not point to a directory');
  }

  const items: TreeItem[] = data.map((item: any) => ({
    name: item.name,
    path: item.path,
    type: (item.type === 'dir' ? 'dir' : 'file') as 'dir' | 'file',
    size: item.size,
  }));

  return items.sort((a, b) => {
    // Folders first, then alphabetically
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

async function fetchBitbucketTree(config: Omit<RepoConfig, 'filePath'> & { filePath: string }): Promise<TreeItem[]> {
  const path = config.filePath || '';
  const url = `https://api.bitbucket.org/2.0/repositories/${config.owner}/${config.repo}/src/${config.branch}/${path}`;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${config.token}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `Failed to fetch directory: ${response.status}`);
  }

  const data = await response.json();
  
  const items: TreeItem[] = (data.values || []).map((item: any) => ({
    name: item.path.split('/').pop() || item.path,
    path: item.path,
    type: (item.type === 'commit_directory' ? 'dir' : 'file') as 'dir' | 'file',
    size: item.size,
  }));

  return items.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

// GitHub API functions
async function fetchGitHubFile(config: RepoConfig): Promise<FileContent> {
  const url = `https://api.github.com/repos/${config.owner}/${config.repo}/contents/${config.filePath}?ref=${config.branch}`;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${config.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Failed to fetch file: ${response.status}`);
  }

  const data = await response.json();
  
  if (data.type !== 'file') {
    throw new Error('Path does not point to a file');
  }

  const content = data.encoding === 'base64' 
    ? atob(data.content.replace(/\n/g, ''))
    : data.content;

  return {
    content,
    sha: data.sha,
    encoding: data.encoding,
  };
}

async function updateGitHubFile(config: RepoConfig, content: string, sha: string): Promise<CommitResult> {
  const url = `https://api.github.com/repos/${config.owner}/${config.repo}/contents/${config.filePath}`;
  
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${config.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: 'Updated file via Git File Editor',
      content: btoa(content),
      sha,
      branch: config.branch,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    
    // Provide helpful error messages for common issues
    if (response.status === 403) {
      if (error.message?.includes('personal access token')) {
        throw new Error(
          'Permission denied: Your Personal Access Token does not have write access. ' +
          'Please create a new token with "Contents: Read and write" permission at GitHub Settings > Developer settings > Personal access tokens.'
        );
      }
      throw new Error('Permission denied: You do not have write access to this repository.');
    }
    
    if (response.status === 409) {
      throw new Error('Conflict: The file was modified. Please reload the file and try again.');
    }
    
    throw new Error(error.message || `Failed to update file: ${response.status}`);
  }

  const data = await response.json();
  
  return {
    success: true,
    message: 'Changes pushed successfully',
    commitUrl: data.commit?.html_url,
  };
}

// Bitbucket API functions
async function fetchBitbucketFile(config: RepoConfig): Promise<FileContent> {
  // First, get the file content
  const contentUrl = `https://api.bitbucket.org/2.0/repositories/${config.owner}/${config.repo}/src/${config.branch}/${config.filePath}`;
  
  const contentResponse = await fetch(contentUrl, {
    headers: {
      'Authorization': `Bearer ${config.token}`,
    },
  });

  if (!contentResponse.ok) {
    const error = await contentResponse.text();
    throw new Error(error || `Failed to fetch file: ${contentResponse.status}`);
  }

  const content = await contentResponse.text();

  // Get the latest commit for this branch to use as parent
  const commitsUrl = `https://api.bitbucket.org/2.0/repositories/${config.owner}/${config.repo}/commits/${config.branch}?pagelen=1`;
  
  const commitsResponse = await fetch(commitsUrl, {
    headers: {
      'Authorization': `Bearer ${config.token}`,
    },
  });

  let commitId = '';
  if (commitsResponse.ok) {
    const commitsData = await commitsResponse.json();
    commitId = commitsData.values?.[0]?.hash || '';
  }

  return {
    content,
    commitId,
    encoding: 'utf-8',
  };
}

async function updateBitbucketFile(config: RepoConfig, content: string): Promise<CommitResult> {
  const url = `https://api.bitbucket.org/2.0/repositories/${config.owner}/${config.repo}/src`;
  
  const formData = new FormData();
  formData.append(config.filePath, content);
  formData.append('message', 'Updated file via Git File Editor');
  formData.append('branch', config.branch);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    
    if (response.status === 403) {
      throw new Error(
        'Permission denied: Your app password does not have write access. ' +
        'Please create a new app password with "Repositories: Write" permission in Bitbucket Settings.'
      );
    }
    
    throw new Error(error.error?.message || `Failed to update file: ${response.status}`);
  }

  return {
    success: true,
    message: 'Changes pushed successfully',
    commitUrl: `https://bitbucket.org/${config.owner}/${config.repo}/commits/${config.branch}`,
  };
}

// Unified API
export async function fetchFile(config: RepoConfig): Promise<FileContent> {
  if (config.provider === 'github') {
    return fetchGitHubFile(config);
  } else {
    return fetchBitbucketFile(config);
  }
}

export async function updateFile(config: RepoConfig, content: string, sha?: string): Promise<CommitResult> {
  if (config.provider === 'github') {
    if (!sha) {
      throw new Error('SHA required for GitHub updates');
    }
    return updateGitHubFile(config, content, sha);
  } else {
    return updateBitbucketFile(config, content);
  }
}

// Validate repository access
export async function validateAccess(config: RepoConfig): Promise<boolean> {
  try {
    if (config.provider === 'github') {
      const url = `https://api.github.com/repos/${config.owner}/${config.repo}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${config.token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
      });
      return response.ok;
    } else {
      const url = `https://api.bitbucket.org/2.0/repositories/${config.owner}/${config.repo}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${config.token}`,
        },
      });
      return response.ok;
    }
  } catch {
    return false;
  }
}

// Get file extension for Monaco language detection
export function getLanguageFromPath(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  
  const languageMap: Record<string, string> = {
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'py': 'python',
    'rb': 'ruby',
    'java': 'java',
    'go': 'go',
    'rs': 'rust',
    'cpp': 'cpp',
    'c': 'c',
    'cs': 'csharp',
    'php': 'php',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'sass': 'sass',
    'less': 'less',
    'json': 'json',
    'xml': 'xml',
    'yaml': 'yaml',
    'yml': 'yaml',
    'md': 'markdown',
    'sql': 'sql',
    'sh': 'shell',
    'bash': 'shell',
    'zsh': 'shell',
    'dockerfile': 'dockerfile',
    'graphql': 'graphql',
    'vue': 'vue',
    'svelte': 'svelte',
  };

  return languageMap[ext] || 'plaintext';
}
