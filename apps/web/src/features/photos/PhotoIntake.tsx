import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { PHOTO_LIMITS, PHOTO_MIME_TYPES } from "@paneltone/shared";

interface PhotoIntakeProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
}

export function PhotoIntake({ files, onFilesChange }: PhotoIntakeProps) {
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const next = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(next);
    return () => next.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [files]);

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (incoming.length === 0) return;
    if (files.length + incoming.length > PHOTO_LIMITS.max) {
      setError(`Choose at most ${PHOTO_LIMITS.max} photographs in total.`);
      return;
    }
    if (
      incoming.some(
        (file) =>
          !(PHOTO_MIME_TYPES as readonly string[]).includes(file.type) ||
          file.size > PHOTO_LIMITS.maxBytes ||
          file.size === 0,
      )
    ) {
      setError("Choose JPEG, PNG or WebP photographs up to 10 MB each.");
      return;
    }
    const combined = [...files, ...incoming];
    const identities = combined.map((file) => `${file.name}:${file.size}:${file.lastModified}`);
    if (new Set(identities).size !== combined.length) {
      setError("That photograph has already been added.");
      return;
    }
    onFilesChange(combined);
    setError("");
  }

  return (
    <div>
      <div className="photo-dropzone">
        <div className="capture-icon" aria-hidden="true">
          +
        </div>
        <h3>One panel. A few perspectives.</h3>
        <p>
          Add {PHOTO_LIMITS.min}–{PHOTO_LIMITS.max} photographs to prepare a colour match.
        </p>
        <div className="capture-actions">
          <label className="button primary file-button">
            Upload photos
            <input
              className="file-input"
              type="file"
              accept={PHOTO_MIME_TYPES.join(",")}
              multiple
              onChange={addPhotos}
            />
          </label>
          <label className="button secondary file-button">
            Take a photo
            <input
              className="file-input"
              type="file"
              accept={PHOTO_MIME_TYPES.join(",")}
              capture="environment"
              onChange={addPhotos}
            />
          </label>
        </div>
        <p className="small muted">JPEG, PNG or WebP · Up to 10 MB per photograph</p>
      </div>
      <div className="photo-count" aria-live="polite">
        {files.length} of {PHOTO_LIMITS.max} added
        {files.length < PHOTO_LIMITS.min
          ? ` · ${PHOTO_LIMITS.min - files.length} more needed`
          : " · Ready for the next stage"}
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <div className="photo-grid">
        {previews.map(({ file, url }, index) => (
          <figure key={url} className="photo-tile">
            <img src={url} alt={`Panel photograph ${index + 1}: ${file.name}`} />
            <figcaption>
              <span>View {index + 1}</span>
              <button
                type="button"
                aria-label={`Remove photograph ${index + 1}`}
                onClick={() => {
                  onFilesChange(files.filter((_, i) => i !== index));
                  setError("");
                }}
              >
                Remove
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="muted small">
        Originals are included when you save a work-order JSON file.
        {import.meta.env.MODE !== "hosted" && " AI review sends resized copies to OpenAI."}
      </p>
    </div>
  );
}
