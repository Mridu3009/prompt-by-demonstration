import { useEffect, useRef } from "react";
import { describeRegion, regionNeedsText } from "../lib/generatePrompt";
import { regionColor } from "../lib/geometry";
import { OPERATIONS, type Operation, type Region } from "../types";
import "./InstructionInput.css";

type InstructionInputProps = {
  regions: Region[];
  selected: Region | null;
  sceneNote: string;
  sampleLoaded: boolean;
  onSelect: (id: string) => void;
  onInstruction: (value: string) => void;
  onInstructionFocus: () => void;
  onInstructionBlur: () => void;
  onOperation: (operation: Operation) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSceneNote: (value: string) => void;
};

export function InstructionInput({
  regions,
  selected,
  sceneNote,
  sampleLoaded,
  onSelect,
  onInstruction,
  onInstructionFocus,
  onInstructionBlur,
  onOperation,
  onDuplicate,
  onDelete,
  onSceneNote,
}: InstructionInputProps) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const seenId = useRef<string | null>(null);
  const operation = OPERATIONS.find((item) => item.id === selected?.operation);

  useEffect(() => {
    if (!selected || selected.id === seenId.current) return;
    const shouldFocus = selected.instruction.trim().length === 0;
    seenId.current = selected.id;
    if (shouldFocus) areaRef.current?.focus();
  }, [selected]);

  return (
    <section className="panel" aria-labelledby="instruction-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Step 3</p>
          <h2 id="instruction-heading">Instruction</h2>
        </div>
        {selected && (
          <div className="inline-actions">
            <button type="button" className="btn" onClick={onDuplicate}>
              Duplicate
            </button>
            <button type="button" className="btn btn-danger" onClick={onDelete}>
              Delete
            </button>
          </div>
        )}
      </div>

      {regions.length > 0 && (
        <ul className="region-list">
          {regions.map((region, index) => {
            const label = region.instruction.trim() || operationLabel(region);
            return (
              <li key={region.id}>
                <button
                  type="button"
                  className="region-pick"
                  aria-pressed={region.id === selected?.id}
                  onClick={() => onSelect(region.id)}
                >
                  <span className="swatch" style={{ background: regionColor(index) }} />
                  <span className="region-pick-copy">
                    <span className="region-pick-title">
                      Region {index + 1}
                      {regionNeedsText(region) ? " · needs a description" : ""}
                    </span>
                    <span className="region-pick-meta">{label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected ? (
        <div className="instruction-form">
          <p className="measure">
            Region {regions.findIndex((region) => region.id === selected.id) + 1} {describeRegion(selected)}.
            It spans {Math.round(selected.width * 100)}% of the width and {Math.round(selected.height * 100)}% of
            the height.
          </p>

          <div className="operation-row" role="group" aria-label="Edit operation">
            {OPERATIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="seg-btn"
                aria-pressed={item.id === selected.operation}
                onClick={() => onOperation(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="hint">{operation?.hint}</p>

          <label className="field-label" htmlFor="region-instruction">
            What should happen here?
          </label>
          <textarea
            id="region-instruction"
            ref={areaRef}
            value={selected.instruction}
            placeholder="Example: warm sunset with peach clouds"
            rows={4}
            onChange={(event) => onInstruction(event.target.value)}
            onFocus={onInstructionFocus}
            onBlur={onInstructionBlur}
          />
        </div>
      ) : (
        <p className="empty-copy">
          {regions.length === 0
            ? "Draw a mark on the image. The instruction you write for that mark becomes part of the prompt."
            : "Select a mark to describe it."}
          {sampleLoaded && regions.length === 0
            ? " On the sample, mark the sky and restyle it as a warm sunset."
            : ""}
        </p>
      )}

      <label className="field-label" htmlFor="scene-note">
        Scene note <span>optional, applies to the whole image</span>
      </label>
      <textarea
        id="scene-note"
        value={sceneNote}
        rows={2}
        placeholder="Example: keep the afternoon light consistent"
        onChange={(event) => onSceneNote(event.target.value)}
      />
    </section>
  );
}

function operationLabel(region: Region): string {
  return OPERATIONS.find((item) => item.id === region.operation)?.label ?? region.operation;
}
