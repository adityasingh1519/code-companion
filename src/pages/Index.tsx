import { useGitEditor } from '@/hooks/use-git-editor';
import { RepoAccessForm } from '@/components/RepoAccessForm';
import { FileEditorView } from '@/components/FileEditorView';
import { FileBrowser } from '@/components/FileBrowser';

const Index = () => {
  const {
    status,
    error,
    fileContent,
    config,
    browsingRepo,
    connectToRepo,
    selectFile,
    saveFile,
    setHasChanges,
    reset,
    backToFileBrowser,
  } = useGitEditor();

  const isConnecting = status === 'validating' || status === 'fetching';
  const isEditorReady = config && fileContent && !browsingRepo && (status === 'ready' || status === 'saving' || status === 'success' || status === 'error');
  const isFileBrowserReady = config && browsingRepo;

  if (isEditorReady) {
    return (
      <FileEditorView
        config={config}
        initialContent={fileContent.content}
        status={status}
        onSave={saveFile}
        onBack={backToFileBrowser}
        onContentChange={setHasChanges}
      />
    );
  }

  if (isFileBrowserReady) {
    return (
      <FileBrowser
        config={config}
        onFileSelect={selectFile}
        onBack={reset}
      />
    );
  }

  return (
    <RepoAccessForm
      onSubmit={connectToRepo}
      isLoading={isConnecting}
      error={error}
    />
  );
};

export default Index;
