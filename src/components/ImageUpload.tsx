import { useRef, type ChangeEvent } from "react";
import type { WorkspaceImage } from "../types";
import "./ImageUpload.css";

type ImageUploadProps = {
  image: WorkspaceImage | null;
  busy: boolean;
  onFile: (file: File) => void;
  onSample: () => void;
};

export function ImageUpload({ image, busy, onFile, onSample }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    inputRef.current?.click();
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  }

  return (
    <div className={image ? "upload upload-compact" : "upload"}>
      <input
        ref={inputRef}
        className="upload-input"
        type="file"
        accept="image/*"
        onChange={onInputChange}
      />

      {image ? (
        <div className="upload-bar">
          <div>
            <p className="upload-name">{image.name}</p>
            <p className="upload-meta">
              {image.width}×{image.height}
              {image.source === "sample" ? " · sample image" : " · local file, not uploaded"}
            </p>
          </div>
          <div className="upload-actions">
            <button type="button" className="btn" onClick={openPicker} disabled={busy}>
              {busy ? "Opening…" : "Replace image"}
            </button>
          </div>
        </div>
      ) : (
        <div className="upload-empty">
          <p className="eyebrow">Step 1</p>
          <h2>Start from a reference image</h2>
          <p>
            Drop a picture on this panel, or choose a file. You can also open a sample landscape
            and mark it immediately.
          </p>
          <div className="upload-actions">
            <button type="button" className="btn btn-primary" onClick={openPicker} disabled={busy}>
              {busy ? "Opening…" : "Choose image"}
            </button>
            <button type="button" className="btn" onClick={onSample} disabled={busy}>
              Load sample landscape
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
