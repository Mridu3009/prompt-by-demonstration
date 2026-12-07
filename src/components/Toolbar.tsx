import { MEDIUMS, PROMPT_STYLES, type Medium, type PromptStyle } from "../types";
import "./Toolbar.css";

type ToolbarProps = {
  canUndo: boolean;
  canRedo: boolean;
  canDelete: boolean;
  canClear: boolean;
  canReset: boolean;
  busy: boolean;
  zoom: number;
  promptStyle: PromptStyle;
  medium: Medium;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  onClear: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onSample: () => void;
  onReset: () => void;
  onPromptStyle: (style: PromptStyle) => void;
  onMedium: (medium: Medium) => void;
  copyState: "idle" | "copied" | "failed";
  onCopy: () => void;
  onDownload: () => void;
};

export function Toolbar({
  canUndo,
  canRedo,
  canDelete,
  canClear,
  canReset,
  busy,
  zoom,
  promptStyle,
  medium,
  onUndo,
  onRedo,
  onDelete,
  onClear,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onSample,
  onReset,
  onPromptStyle,
  onMedium,
  copyState,
  onCopy,
  onDownload,
}: ToolbarProps) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Workspace tools">
      <div className="toolbar-row">
        <div className="tool-group">
          <button type="button" className="btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            Undo
          </button>
          <button
            type="button"
            className="btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
          >
            Redo
          </button>
        </div>
        <div className="tool-group">
          <button type="button" className="btn" onClick={onDelete} disabled={!canDelete} title="Delete (Delete)">
            Delete mark
          </button>
          <button type="button" className="btn" onClick={onClear} disabled={!canClear}>
            Clear marks
          </button>
        </div>
        <div className="tool-group" aria-label="Zoom">
          <button type="button" className="btn" onClick={onZoomOut} disabled={zoom <= 0.5}>
            −
          </button>
          <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
          <button type="button" className="btn" onClick={onZoomIn} disabled={zoom >= 2}>
            +
          </button>
          <button type="button" className="btn" onClick={onZoomReset} disabled={zoom === 1}>
            Fit
          </button>
        </div>
        <div className="tool-group">
          <button type="button" className="btn" onClick={onSample} disabled={busy}>
            Sample image
          </button>
          <button type="button" className="btn" onClick={onReset} disabled={!canReset || busy}>
            Reset
          </button>
        </div>
      </div>

      <div className="toolbar-row">
        <fieldset className="choice">
          <legend>Prompt length</legend>
          <div className="seg">
            {PROMPT_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                className="seg-btn"
                aria-pressed={promptStyle === style.id}
                onClick={() => onPromptStyle(style.id)}
              >
                {style.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="choice">
          <legend>Medium</legend>
          <div className="seg">
            {MEDIUMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="seg-btn"
                aria-pressed={medium === item.id}
                onClick={() => onMedium(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="tool-group tool-group-end">
          <button type="button" className="btn btn-primary" onClick={onCopy}>
            {copyState === "copied" ? "Copied" : "Copy"}
          </button>
          <button type="button" className="btn" onClick={onDownload}>
            Download
          </button>
        </div>
      </div>
      <p className="toolbar-hints">
        Ctrl+Z undoes a mark. Delete removes the selected mark. Esc clears the selection. Undo covers
        marks and their instructions, not the scene note.
      </p>
    </div>
  );
}
