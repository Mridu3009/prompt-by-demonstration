import { useEffect, useRef } from "react";
import type { PromptRule } from "../types";
import "./GeneratedPrompt.css";

type GeneratedPromptProps = {
  text: string;
  edited: boolean;
  stale: boolean;
  missingCount: number;
  rules: PromptRule[];
  copyState: "idle" | "copied" | "failed";
  onChange: (text: string) => void;
  onCopy: () => Promise<boolean>;
  onDownload: () => void;
  onRegenerate: () => void;
};

export function GeneratedPrompt({
  text,
  edited,
  stale,
  missingCount,
  rules,
  copyState,
  onChange,
  onCopy,
  onDownload,
  onRegenerate,
}: GeneratedPromptProps) {
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (copyState === "failed") textRef.current?.select();
  }, [copyState]);

  async function handleCopy() {
    const copied = await onCopy();
    if (!copied) textRef.current?.select();
  }

  const badge = stale ? "Edited · marks changed" : edited ? "Edited by you" : "Synced with marks";

  return (
    <section className="panel prompt-panel" aria-labelledby="prompt-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Step 4</p>
          <h2 id="prompt-heading">Generated prompt</h2>
        </div>
        <span className={edited ? "badge badge-warn" : "badge"}>{badge}</span>
      </div>

      <p className="hint">
        Built by local rules from your marks. Edit the text if you want, then copy it into any image
        model. Regenerate replaces your edits with a fresh reading of the marks.
      </p>

      {missingCount > 0 && (
        <p className="warning" role="status">
          {missingCount} region{missingCount === 1 ? "" : "s"} still need a description. The prompt
          names {missingCount === 1 ? "that gap" : "those gaps"} instead of inventing one.
        </p>
      )}

      <textarea
        ref={textRef}
        className="prompt-text"
        aria-label="Generated prompt"
        value={text}
        rows={12}
        spellCheck
        onChange={(event) => onChange(event.target.value)}
      />

      <div className="prompt-actions">
        <button type="button" className="btn btn-primary" onClick={() => void handleCopy()}>
          {copyState === "copied" ? "Copied" : "Copy prompt"}
        </button>
        <button type="button" className="btn" onClick={onDownload}>
          Download .txt
        </button>
        <button type="button" className="btn" onClick={onRegenerate} disabled={!edited}>
          Regenerate
        </button>
      </div>
      {copyState === "failed" && (
        <p className="warning" role="status">
          The clipboard was blocked. The prompt is selected, so you can copy it with Ctrl+C.
        </p>
      )}

      <details className="rules">
        <summary>How this prompt was built</summary>
        <ul>
          {rules.map((rule) => (
            <li key={rule.title}>
              <strong>{rule.title}.</strong> {rule.detail}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
