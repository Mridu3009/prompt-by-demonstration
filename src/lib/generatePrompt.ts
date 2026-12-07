import type { Medium, PromptResult, PromptStyle, Region, WorkspaceImage } from "../types";

const MEDIUM_LINE: Record<Medium, string> = {
  match: "Match the medium, texture, and level of detail of the reference image.",
  photorealistic: "Render the finished picture photorealistically, while keeping the reference recognizable.",
  illustration: "Render the finished picture as one cohesive illustration.",
  cinematic: "Give the finished picture a cinematic photographic look, while keeping the reference recognizable.",
};

/**
 * Turns marked regions into a prompt.
 * Position and size become spatial phrases. The user's sentence is quoted, not rewritten.
 * Remove and Preserve are complete without a sentence. The other operations are not.
 */
export function regionNeedsText(region: Region): boolean {
  if (region.operation === "remove" || region.operation === "preserve") return false;
  return region.instruction.trim().length === 0;
}

export function describeRegion(region: Region): string {
  return `covers ${sizeName(region)} ${placePhrase(region)}`;
}

export function generatePrompt(input: {
  image: WorkspaceImage | null;
  regions: Region[];
  sceneNote: string;
  style: PromptStyle;
  medium: Medium;
}): PromptResult {
  const { image, regions, style, medium } = input;
  const sceneNote = input.sceneNote.trim();
  const rules: PromptResult["rules"] = [];

  if (!image) {
    return {
      text: "Upload a reference image, mark the areas that should change, and describe each mark. The prompt will be written from those demonstrations.",
      rules: [
        {
          title: "Waiting for an image",
          detail: "Nothing is generated yet, because there is no reference picture.",
        },
      ],
    };
  }

  const mediumLine = MEDIUM_LINE[medium];
  rules.push({ title: "Medium", detail: mediumLine });

  if (regions.length === 0 && !sceneNote) {
    return {
      text: `Reference image: ${clean(image.name)}. No regions are marked yet. Mark an area and describe what should change there. Unmarked areas will be left as they are.`,
      rules: [
        ...rules,
        {
          title: "No marks yet",
          detail: "The prompt stays a placeholder until you draw at least one region.",
        },
      ],
    };
  }

  const edits = regions.map((region, index) => regionSentence(region, index, style === "concise"));
  regions.forEach((region, index) => {
    const note = region.instruction.trim();
    rules.push({
      title: `Region ${index + 1}`,
      detail: `${capitalize(region.operation)} · ${describeRegion(region)}${note ? ` · “${clean(note)}”` : ""}`,
    });
  });

  const missing = regions.filter(regionNeedsText).length;
  if (missing > 0) {
    rules.push({
      title: "Incomplete marks",
      detail: `${missing} region${missing === 1 ? "" : "s"} still need a description before the edit is fully specified.`,
    });
  }

  if (sceneNote) {
    rules.push({ title: "Scene note", detail: clean(sceneNote) });
  }

  rules.push({
    title: "Unmarked areas",
    detail: "Anything outside a mark is kept, including the camera angle and framing.",
  });

  const constraints = [
    "Leave every unmarked area unchanged.",
    "Keep the original camera angle, framing, and aspect ratio.",
    "Do not add captions, logos, watermarks, or objects that no region asked for.",
  ];

  if (style === "concise") {
    const parts = [
      `Edit the reference image "${clean(image.name)}" in place.`,
      mediumLine,
      ...edits,
      sceneNote ? `Overall note: ${clean(sceneNote)}.` : "",
      missing > 0
        ? `${missing} marked region${missing === 1 ? " still needs" : "s still need"} a description.`
        : "",
      "Leave every unmarked area unchanged, and do not add captions or unrequested objects.",
    ].filter(Boolean);

    return { text: parts.join(" "), rules };
  }

  const lines = [
    "Task: Edit the reference image in place.",
    "",
    `Reference: ${clean(image.name)} (${image.width}×${image.height}).`,
    `Medium: ${mediumLine}`,
    "",
    "Edits:",
    ...(edits.length > 0 ? edits.map((edit, index) => `${index + 1}. ${edit}`) : ["1. No spatial edits. Use the scene note only."]),
  ];

  if (sceneNote) {
    lines.push("", "Scene note:", sceneNote);
  }

  if (missing > 0) {
    lines.push(
      "",
      `Incomplete: ${missing} marked region${missing === 1 ? "" : "s"} still need a description. Those edits are named above but not fully specified.`,
    );
  }

  lines.push("", "Constraints:", ...constraints.map((line) => `- ${line}`));

  return { text: lines.join("\n"), rules };
}

function regionSentence(region: Region, index: number, flatten: boolean): string {
  const where = `Region ${index + 1} ${describeRegion(region)}.`;
  return `${where} ${operationSentence(region, flatten)}`;
}

function operationSentence(region: Region, flatten: boolean): string {
  const note = region.instruction.trim();
  const quoted = note ? quote(note, flatten) : "";

  switch (region.operation) {
    case "restyle":
      return quoted
        ? `Restyle what is already there so that it becomes ${quoted}.`
        : "Restyle what is already there. This edit is incomplete until you describe the look.";
    case "replace":
      return quoted
        ? `Replace the marked content with ${quoted}.`
        : "Replace the marked content. This edit is incomplete until you describe the replacement.";
    case "remove":
      return quoted
        ? `Remove the marked content and reconstruct a believable continuation of the surrounding image. Note: ${quoted}.`
        : "Remove the marked content and reconstruct a believable continuation of the surrounding image.";
    case "emphasize":
      return quoted
        ? `Keep this area and give it more visual emphasis: ${quoted}.`
        : "Keep this area and give it more visual emphasis. This edit is incomplete until you say how.";
    case "preserve":
      return quoted
        ? `Preserve this area exactly as in the reference. Additional constraint: ${quoted}.`
        : "Preserve this area exactly as in the reference.";
    default: {
      const neverOp: never = region.operation;
      return neverOp;
    }
  }
}

function placePhrase(region: Region): string {
  const cx = region.x + region.width / 2;
  const cy = region.y + region.height / 2;
  const column = cx < 0.34 ? "left" : cx > 0.66 ? "right" : "center";
  const row = cy < 0.34 ? "upper" : cy > 0.66 ? "lower" : "middle";

  if (row === "middle" && column === "center") return "in the center";
  if (row === "middle") return `on the ${column} side`;
  if (column === "center") return row === "upper" ? "across the top" : "across the bottom";
  return `in the ${row} ${column}`;
}

function sizeName(region: Region): string {
  const area = region.width * region.height;
  if (area < 0.04) return "a small detail";
  if (area < 0.15) return "a modest area";
  if (area < 0.4) return "a large area";
  return "most of the picture";
}

function quote(value: string, flatten: boolean): string {
  const text = flatten ? clean(value) : value.trim();
  return `"${text}"`;
}

function clean(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
