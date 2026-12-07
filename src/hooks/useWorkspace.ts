import { useEffect, useMemo, useRef, useState } from "react";
import { downloadText, promptFileName } from "../lib/downloadText";
import { generatePrompt, regionNeedsText } from "../lib/generatePrompt";
import { offsetCopy } from "../lib/geometry";
import { readImageFile } from "../lib/readImage";
import { createSampleImage } from "../lib/sampleImage";
import type { Medium, Operation, PromptStyle, Region, WorkspaceImage } from "../types";

type Pending =
  | { type: "reset" }
  | { type: "sample" }
  | { type: "file"; file: File };

const HISTORY_LIMIT = 50;

/**
 * One place owns the image, the marks, and the prompt.
 * Refs mirror the latest values so undo, keyboard shortcuts, and blur
 * all see the same marks without waiting for the next render.
 */
export function useWorkspace() {
  const [image, setImage] = useState<WorkspaceImage | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [past, setPast] = useState<Region[][]>([]);
  const [future, setFuture] = useState<Region[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sceneNote, setSceneNote] = useState("");
  const [promptStyle, setPromptStyle] = useState<PromptStyle>("detailed");
  const [medium, setMedium] = useState<Medium>("match");
  const [zoom, setZoom] = useState(1);
  const [promptText, setPromptText] = useState(
    () =>
      generatePrompt({
        image: null,
        regions: [],
        sceneNote: "",
        style: "detailed",
        medium: "match",
      }).text,
  );
  const [promptEdited, setPromptEdited] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  const regionsRef = useRef(regions);
  const imageRef = useRef(image);
  const sceneNoteRef = useRef(sceneNote);
  const pastRef = useRef(past);
  const futureRef = useRef(future);
  const selectedIdRef = useRef(selectedId);
  const instructionBaseline = useRef<Region[] | null>(null);

  regionsRef.current = regions;
  imageRef.current = image;
  sceneNoteRef.current = sceneNote;
  pastRef.current = past;
  futureRef.current = future;
  selectedIdRef.current = selectedId;

  const generated = useMemo(
    () => generatePrompt({ image, regions, sceneNote, style: promptStyle, medium }),
    [image, regions, sceneNote, promptStyle, medium],
  );
  const generatedRef = useRef(generated);
  generatedRef.current = generated;

  const promptTextRef = useRef(promptText);
  promptTextRef.current = promptText;

  useEffect(() => {
    if (promptEdited) return;
    promptTextRef.current = generated.text;
    setPromptText(generated.text);
  }, [generated.text, promptEdited]);

  useEffect(() => {
    if (copyState === "idle") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  function pushHistory(previous: Region[]) {
    pastRef.current = [...pastRef.current, previous].slice(-HISTORY_LIMIT);
    futureRef.current = [];
    setPast(pastRef.current);
    setFuture(futureRef.current);
  }

  function applyRegions(next: Region[], selectId?: string | null) {
    regionsRef.current = next;
    setRegions(next);
    if (selectId !== undefined) selectRegion(selectId);
  }

  function commitRegions(next: Region[], selectId?: string | null) {
    pushHistory(regionsRef.current);
    applyRegions(next, selectId);
  }

  function selectRegion(id: string | null) {
    selectedIdRef.current = id;
    setSelectedId(id);
  }

  function undo() {
    const items = pastRef.current;
    if (items.length === 0) return;
    const previous = items[items.length - 1];
    pastRef.current = items.slice(0, -1);
    futureRef.current = [regionsRef.current, ...futureRef.current];
    setPast(pastRef.current);
    setFuture(futureRef.current);
    applyRegions(previous);
  }

  function redo() {
    const items = futureRef.current;
    if (items.length === 0) return;
    const next = items[0];
    futureRef.current = items.slice(1);
    pastRef.current = [...pastRef.current, regionsRef.current].slice(-HISTORY_LIMIT);
    setPast(pastRef.current);
    setFuture(futureRef.current);
    applyRegions(next);
  }

  function releaseImage(current: WorkspaceImage | null) {
    if (current?.source === "upload") URL.revokeObjectURL(current.url);
  }

  function adopt(next: WorkspaceImage) {
    releaseImage(imageRef.current);
    imageRef.current = next;
    setImage(next);
    applyRegions([], null);
    pastRef.current = [];
    futureRef.current = [];
    setPast([]);
    setFuture([]);
    sceneNoteRef.current = "";
    setSceneNote("");
    setPromptEdited(false);
    setError(null);
    setPending(null);
  }

  function resetWorkspace() {
    releaseImage(imageRef.current);
    imageRef.current = null;
    setImage(null);
    applyRegions([], null);
    pastRef.current = [];
    futureRef.current = [];
    setPast([]);
    setFuture([]);
    sceneNoteRef.current = "";
    setSceneNote("");
    setZoom(1);
    setPromptEdited(false);
    setError(null);
    setPending(null);
  }

  function hasWork() {
    return (
      imageRef.current !== null ||
      regionsRef.current.length > 0 ||
      sceneNoteRef.current.trim().length > 0
    );
  }

  function requestFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file, such as PNG, JPG, WEBP, or GIF.");
      return;
    }
    if (hasWork()) {
      setPending({ type: "file", file });
      return;
    }
    void loadFile(file);
  }

  async function loadFile(file: File) {
    setBusy(true);
    try {
      adopt(await readImageFile(file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open that image.");
    } finally {
      setBusy(false);
    }
  }

  function requestSample() {
    setError(null);
    if (hasWork()) {
      setPending({ type: "sample" });
      return;
    }
    try {
      adopt(createSampleImage());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not draw the sample image.");
    }
  }

  function requestReset() {
    if (!hasWork() && !promptEdited) return;
    setPending({ type: "reset" });
  }

  async function confirmPending() {
    const action = pending;
    setPending(null);
    if (!action) return;
    if (action.type === "reset") {
      resetWorkspace();
      return;
    }
    if (action.type === "sample") {
      try {
        adopt(createSampleImage());
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Could not draw the sample image.");
      }
      return;
    }
    await loadFile(action.file);
  }

  function deleteSelected() {
    const id = selectedIdRef.current;
    if (!id) return;
    const current = regionsRef.current;
    if (!current.some((region) => region.id === id)) return;
    commitRegions(
      current.filter((region) => region.id !== id),
      null,
    );
  }

  function clearRegions() {
    if (regionsRef.current.length === 0) return;
    commitRegions([], null);
  }

  function setInstruction(instruction: string) {
    const id = selectedIdRef.current;
    if (!id) return;
    const next = regionsRef.current.map((region) =>
      region.id === id ? { ...region, instruction } : region,
    );
    applyRegions(next);
  }

  function rememberInstruction() {
    instructionBaseline.current = [...regionsRef.current];
  }

  function commitInstructionEdit() {
    const baseline = instructionBaseline.current;
    instructionBaseline.current = null;
    if (!baseline) return;
    const id = selectedIdRef.current;
    const before = baseline.find((region) => region.id === id);
    const after = regionsRef.current.find((region) => region.id === id);
    if (!before || !after || before.instruction === after.instruction) return;
    pushHistory(baseline);
  }

  function setOperation(operation: Operation) {
    const id = selectedIdRef.current;
    if (!id) return;
    const current = regionsRef.current;
    const existing = current.find((region) => region.id === id);
    if (!existing || existing.operation === operation) return;
    commitRegions(current.map((region) => (region.id === id ? { ...region, operation } : region)));
  }

  function duplicateSelected() {
    const id = selectedIdRef.current;
    const current = regionsRef.current;
    const region = current.find((item) => item.id === id);
    if (!region) return;
    const copy: Region = {
      ...region,
      id: crypto.randomUUID(),
      ...offsetCopy(region),
    };
    commitRegions([...current, copy], copy.id);
  }

  function updateSceneNote(note: string) {
    sceneNoteRef.current = note;
    setSceneNote(note);
  }

  function editPrompt(text: string) {
    promptTextRef.current = text;
    setPromptText(text);
    setPromptEdited(true);
  }

  function regeneratePrompt() {
    const text = generatedRef.current.text;
    promptTextRef.current = text;
    setPromptText(text);
    setPromptEdited(false);
  }

  async function copyPrompt(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(promptTextRef.current);
      setCopyState("copied");
      return true;
    } catch {
      setCopyState("failed");
      return false;
    }
  }

  function downloadPrompt() {
    downloadText(promptFileName(imageRef.current?.name ?? null), promptTextRef.current);
  }

  function changeZoom(next: number) {
    setZoom(Math.min(2, Math.max(0.5, Math.round(next * 100) / 100)));
  }

  const undoRef = useRef(undo);
  const redoRef = useRef(redo);
  const deleteRef = useRef(deleteSelected);
  undoRef.current = undo;
  redoRef.current = redo;
  deleteRef.current = deleteSelected;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      const meta = event.metaKey || event.ctrlKey;

      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redoRef.current();
        else undoRef.current();
        return;
      }
      if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redoRef.current();
        return;
      }
      if (typing) return;
      if (event.key === "Escape") selectRegion(null);
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteRef.current();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selected = regions.find((region) => region.id === selectedId) ?? null;
  const missingCount = regions.filter(regionNeedsText).length;

  const pendingMessage =
    pending?.type === "reset"
      ? "Reset the workspace? This removes the image, marks, and scene note, and refreshes the prompt."
      : pending
        ? "Open a different image? Current marks and the scene note will be cleared."
        : "";

  return {
    image,
    regions,
    selected,
    selectedId,
    sceneNote,
    promptStyle,
    medium,
    zoom,
    promptText,
    promptEdited,
    promptStale: promptEdited && promptText !== generated.text,
    rules: generated.rules,
    copyState,
    error,
    busy,
    pendingMessage,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    missingCount,
    setSelectedId: selectRegion,
    commitRegions,
    setInstruction,
    rememberInstruction,
    commitInstructionEdit,
    setOperation,
    duplicateSelected,
    deleteSelected,
    clearRegions,
    updateSceneNote,
    setPromptStyle,
    setMedium,
    changeZoom,
    editPrompt,
    regeneratePrompt,
    copyPrompt,
    downloadPrompt,
    undo,
    redo,
    requestFile,
    requestSample,
    requestReset,
    confirmPending,
    cancelPending: () => setPending(null),
    dismissError: () => setError(null),
  };
}
