import { ANALYSIS_LIMITS } from "@paneltone/shared";

function readDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("A photograph could not be read. Please choose it again."));
    reader.readAsDataURL(blob);
  });
}

export async function prepareAnalysisPhotos(files: File[]): Promise<string[]> {
  const images: string[] = [];
  // Process one at a time to limit memory use on mobile devices.
  for (const file of files) {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new Error("A photograph could not be decoded. Choose a valid JPEG, PNG or WebP image.");
    }
    try {
      const scale = Math.min(
        1,
        ANALYSIS_LIMITS.maxDimension / Math.max(bitmap.width, bitmap.height),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser could not prepare the photographs.");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (value) =>
            value ? resolve(value) : reject(new Error("A photograph could not be resized.")),
          "image/jpeg",
          0.82,
        );
      });
      if (blob.size > ANALYSIS_LIMITS.maxImageBytes)
        throw new Error(
          "A photograph is too large for AI review after resizing. Please choose a smaller image.",
        );
      images.push(await readDataUrl(blob));
    } finally {
      bitmap.close();
    }
  }
  return images;
}
