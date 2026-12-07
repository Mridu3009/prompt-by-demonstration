/** A marked rectangle, stored as fractions of the image so it survives resizing. */
export type Region = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  instruction: string;
  operation: Operation;
};

/** What the model should do inside a marked rectangle. */
export type Operation = "restyle" | "replace" | "remove" | "emphasize" | "preserve";

export type PromptStyle = "concise" | "detailed";

export type Medium = "match" | "photorealistic" | "illustration" | "cinematic";

export type WorkspaceImage = {
  url: string;
  name: string;
  width: number;
  height: number;
  source: "upload" | "sample";
};

/** One plain-language reason that contributed to the generated prompt. */
export type PromptRule = {
  title: string;
  detail: string;
};

export type PromptResult = {
  text: string;
  rules: PromptRule[];
};

export const OPERATIONS: { id: Operation; label: string; hint: string }[] = [
  { id: "restyle", label: "Restyle", hint: "Keep what is there, but change how it looks." },
  { id: "replace", label: "Replace", hint: "Swap the marked content for something else." },
  { id: "remove", label: "Remove", hint: "Take the marked content out and repair the background." },
  { id: "emphasize", label: "Emphasize", hint: "Keep it, and make it more important in the picture." },
  { id: "preserve", label: "Preserve", hint: "Tell the model to leave this area alone." },
];

export const PROMPT_STYLES: { id: PromptStyle; label: string }[] = [
  { id: "concise", label: "Concise" },
  { id: "detailed", label: "Detailed" },
];

export const MEDIUMS: { id: Medium; label: string }[] = [
  { id: "match", label: "Match image" },
  { id: "photorealistic", label: "Photo" },
  { id: "illustration", label: "Illustration" },
  { id: "cinematic", label: "Cinematic" },
];
