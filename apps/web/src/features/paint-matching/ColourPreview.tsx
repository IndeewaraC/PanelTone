import { useState } from "react";

export function ColourPreview() {
  const [colour, setColour] = useState("#718791");
  return (
    <section className="card preview-card">
      <p className="eyebrow">Temporary colour preview</p>
      <div
        className="colour-swatch"
        style={{ backgroundColor: colour }}
        role="img"
        aria-label={`Manual colour swatch ${colour}`}
      />
      <h2>Explore a shade</h2>
      <label className="colour-control">
        Manual swatch
        <input type="color" value={colour} onChange={(event) => setColour(event.target.value)} />
        <span>{colour.toUpperCase()}</span>
      </label>
      <p className="muted">
        This is a preview only, not a paint prediction. The swatch is not saved with a work order.
      </p>
    </section>
  );
}
