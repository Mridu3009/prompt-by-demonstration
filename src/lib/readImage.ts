import type { WorkspaceImage } from "../types";

export function readImageFile(file: File): Promise<WorkspaceImage> {
  if (!file.type.startsWith("image/")) {
    return Promise.reject(new Error("Choose an image file, such as PNG, JPG, WEBP, or GIF."));
  }

  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        URL.revokeObjectURL(url);
        reject(new Error("That image has no visible pixels."));
        return;
      }
      resolve({
        url,
        name: file.name || "uploaded-image",
        width: img.naturalWidth,
        height: img.naturalHeight,
        source: "upload",
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file could not be read as an image."));
    };
    img.src = url;
  });
}
