import { useEffect, useState, type DragEvent } from "react";
import { GeneratedPrompt } from "./components/GeneratedPrompt";
import { ImageUpload } from "./components/ImageUpload";
import { InstructionInput } from "./components/InstructionInput";
import { SelectionCanvas } from "./components/SelectionCanvas";
import { Toolbar } from "./components/Toolbar";
import { useWorkspace } from "./hooks/useWorkspace";
import "./App.css";

const STEPS = ["Upload", "Mark", "Instruct", "Prompt"];

/*
  The page keeps one workspace: the image, the marks, and the prompt settings.
  Each panel is its own component. src/lib/generatePrompt.ts turns the marks
  into prompt text with local rules, so there is no server and no API key.
*/
export default function App() {
  const workspace = useWorkspace();
  const [dragging, setDragging] = useState(false);
  const {
    image,
    regions,
    selected,
    sceneNote,
    promptStyle,
    medium,
    zoom,
    promptText,
    promptEdited,
    promptStale,
    rules,
    copyState,
    error,
    busy,
    pendingMessage,
    canUndo,
    canRedo,
    missingCount,
  } = workspace;

  const step = !image ? 1 : regions.length === 0 ? 2 : missingCount > 0 ? 3 : 4;
  const canReset = Boolean(image) || regions.length > 0 || sceneNote.trim().length > 0 || promptEdited;

  useEffect(() => {
    function keepFileInThePage(event: Event) {
      event.preventDefault();
    }
    window.addEventListener("dragover", keepFileInThePage);
    window.addEventListener("drop", keepFileInThePage);
    return () => {
      window.removeEventListener("dragover", keepFileInThePage);
      window.removeEventListener("drop", keepFileInThePage);
    };
  }, []);

  function onDragEnter(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setDragging(true);
  }

  function onDragLeave(event: DragEvent<HTMLElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setDragging(false);
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) workspace.requestFile(file);
  }

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <p className="eyebrow">HCI prototype · runs in the browser</p>
          <h1>Prompt by Demonstration</h1>
          <p className="lede">
            Mark what should change, describe it on the picture, and read the prompt those marks imply.
          </p>
        </div>
        <ol className="steps">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={step === index + 1 ? "step" : undefined}>
              <span>{index + 1}</span>
              {label}
            </li>
          ))}
        </ol>
      </header>

      {error && (
        <div className="banner banner-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn" onClick={workspace.dismissError}>
            Dismiss
          </button>
        </div>
      )}

      {pendingMessage && (
        <div className="banner" role="alertdialog" aria-label="Please confirm">
          <p>{pendingMessage}</p>
          <div className="inline-actions">
            <button type="button" className="btn btn-primary" onClick={() => void workspace.confirmPending()}>
              Continue
            </button>
            <button type="button" className="btn" onClick={workspace.cancelPending}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <Toolbar
        canUndo={canUndo}
        canRedo={canRedo}
        canDelete={selected !== null}
        canClear={regions.length > 0}
        canReset={canReset}
        busy={busy}
        zoom={zoom}
        promptStyle={promptStyle}
        medium={medium}
        copyState={copyState}
        onUndo={workspace.undo}
        onRedo={workspace.redo}
        onDelete={workspace.deleteSelected}
        onClear={workspace.clearRegions}
        onZoomIn={() => workspace.changeZoom(zoom + 0.1)}
        onZoomOut={() => workspace.changeZoom(zoom - 0.1)}
        onZoomReset={() => workspace.changeZoom(1)}
        onSample={workspace.requestSample}
        onReset={workspace.requestReset}
        onPromptStyle={workspace.setPromptStyle}
        onMedium={workspace.setMedium}
        onCopy={() => void workspace.copyPrompt()}
        onDownload={workspace.downloadPrompt}
      />

      <main className="workspace">
        <section
          className={dragging ? "stage is-dropping" : "stage"}
          onDragEnter={onDragEnter}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          {dragging && <div className="drop-veil">Drop the image to open it</div>}
          <ImageUpload
            image={image}
            busy={busy}
            onFile={workspace.requestFile}
            onSample={workspace.requestSample}
          />
          {image && (
            <SelectionCanvas
              image={image}
              regions={regions}
              selectedId={selected?.id ?? null}
              zoom={zoom}
              onSelect={workspace.setSelectedId}
              onCommit={workspace.commitRegions}
            />
          )}
        </section>

        <div className="inspector">
          <InstructionInput
            regions={regions}
            selected={selected}
            sceneNote={sceneNote}
            sampleLoaded={image?.source === "sample"}
            onSelect={workspace.setSelectedId}
            onInstruction={workspace.setInstruction}
            onInstructionFocus={workspace.rememberInstruction}
            onInstructionBlur={workspace.commitInstructionEdit}
            onOperation={workspace.setOperation}
            onDuplicate={workspace.duplicateSelected}
            onDelete={workspace.deleteSelected}
            onSceneNote={workspace.updateSceneNote}
          />
          <GeneratedPrompt
            text={promptText}
            edited={promptEdited}
            stale={promptStale}
            missingCount={missingCount}
            rules={rules}
            copyState={copyState}
            onChange={workspace.editPrompt}
            onCopy={workspace.copyPrompt}
            onDownload={workspace.downloadPrompt}
            onRegenerate={workspace.regeneratePrompt}
          />
        </div>
      </main>

      <footer className="colophon">
        The picture stays on this computer. Prompt text is assembled from the marks by a small set of
        rules in <code>src/lib/generatePrompt.ts</code>.
      </footer>
    </div>
  );
}
