import { useState } from "react";
import type { ChangeEvent } from "react";
import { PHOTO_LIMITS, PHOTO_MIME_TYPES } from "@paneltone/shared";
import { calculate, cardImage, closestCard, normalize } from "./mix";
import type { Mix } from "./mix";

interface Props {
  files: File[];
  mix: Mix;
  update: (value: Mix) => void;
  busy: (value: boolean) => void;
  supplier: string;
}

export function FormulaGenerator({ files, mix, update, busy, supplier }: Props) {
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [candidate, setCandidate] = useState("");

  function change(patch: Partial<Mix>) {
    setError("");
    setCandidate("");
    update({ ...mix, ...patch, generatedVariant: undefined });
  }

  async function upload(event: ChangeEvent<HTMLInputElement>, csv: boolean) {
    const incoming = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!incoming.length) return;
    busy(true);
    try {
      if (csv) {
        const file = incoming[0]!;
        if (file.size > 50000) throw new Error("Choose a formula file up to 50 KB.");
        change({ recipe: await file.text() });
        return;
      }
      if (incoming.length + mix.cards.length > 8) throw new Error("Choose up to eight paint cards.");
      const cards = [...mix.cards];
      for (const file of incoming) {
        if (!(PHOTO_MIME_TYPES as readonly string[]).includes(file.type) || file.size > PHOTO_LIMITS.maxBytes) {
          throw new Error("Choose JPEG, PNG or WebP cards up to 10 MB each.");
        }
        cards.push({ variant: "", image: await cardImage(file) });
      }
      change({ cards });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not read this file.");
    } finally {
      busy(false);
    }
  }

  async function generate() {
    change({});
    busy(true);
    setWorking(true);
    try {
      if (files.length < PHOTO_LIMITS.min) throw new Error("Add at least three panel photographs in step 03.");
      if (!mix.code.trim()) throw new Error("Enter the vehicle paint code.");
      const variants = mix.cards.map((card) => normalize(card.variant));
      if (!variants.length || variants.includes("") || new Set(variants).size !== variants.length) {
        throw new Error("Add a paint card and give each card a different variant code.");
      }
      const variant = await closestCard(files, mix.cards);
      setCandidate(variant);
      calculate(mix, variant);
      update({ ...mix, generatedVariant: variant });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to generate a formula.");
    } finally {
      busy(false);
      setWorking(false);
    }
  }

  let rows: ReturnType<typeof calculate> = [];
  let savedError = "";
  if (mix.generatedVariant) {
    try {
      rows = calculate(mix, mix.generatedVariant);
    } catch {
      savedError = "Check the saved supplier data and generate again.";
    }
  }

  return (
    <section className="card formula" id="formula" onChange={(event) => event.stopPropagation()}>
      <div className="section-heading">
        <span className="step-number">05</span>
        <h2>Generate a mixing formula</h2>
      </div>
      <div className="field-grid">
        <label>OEM paint code
          <input value={mix.code} maxLength={64} onChange={(event) => change({ code: event.target.value })} />
        </label>
        <label>Batch weight (g)
          <input inputMode="decimal" maxLength={16} value={mix.grams} onChange={(event) => change({ grams: event.target.value })} />
        </label>
      </div>
      <h3>Paint cards</h3>
      <p className="muted">Photograph one variant per image in the same light as the panel. Centre the paint in each photo. PanelTone compares the centre of each card with all panel photos.</p>
      <label className="button secondary file-button">
        Add paint cards
        <input className="file-input" type="file" multiple accept={PHOTO_MIME_TYPES.join(",")} onChange={(event) => upload(event, false)} />
      </label>
      {mix.cards.map((card, index) => (
        <div className="mix-card" key={index}>
          <img src={card.image} alt={"Paint card " + (index + 1)} />
          <label>Variant {index + 1}
            <input maxLength={64} value={card.variant} onChange={(event) =>
              change({ cards: mix.cards.map((item, i) => i === index ? { ...item, variant: event.target.value } : item) })} />
          </label>
          <button type="button" className="secondary button" onClick={() =>
            change({ cards: mix.cards.filter((_, i) => i !== index) })}>Remove</button>
        </div>
      ))}
      <h3>Supplier formula · {supplier}</h3>
      <p className="muted">Use verified weights from this paint system. Paste one row per toner or import a CSV without a header. Enter individual weights in mixing order, never cumulative readings.</p>
      <label>Supplier reference and revision
        <input maxLength={120} value={mix.revision} onChange={(event) => change({ revision: event.target.value })} />
      </label>
      <label>Paint code, variant, toner code, grams
        <textarea rows={4} maxLength={50000} value={mix.recipe} onChange={(event) => change({ recipe: event.target.value })} />
      </label>
      <label className="button secondary file-button">Import formula CSV
        <input className="file-input" type="file" accept=".csv,text/csv" onChange={(event) => upload(event, true)} />
      </label>
      <button type="button" className="button primary generate" onClick={generate}>
        {working ? "Comparing photos…" : "Generate formula"}
      </button>
      <div aria-live="polite">
        {(mix.generatedVariant || candidate) && <h3>Photo suggestion · {mix.code} / {mix.generatedVariant || candidate}</h3>}
        {(error || savedError) && <p role="alert" className="error-message">{error || savedError}</p>}
        {rows.length > 0 && (
          <>
            <p>{supplier} · {mix.revision} · {mix.grams} g</p>
            <table>
              <thead><tr><th>Toner</th><th>Add (g)</th><th>Scale (g)</th></tr></thead>
              <tbody>{rows.map((row) => (
                <tr key={row.toner}><td>{row.toner}</td><td>{row.add}</td><td>{row.scale}</td></tr>
              ))}</tbody>
            </table>
            <p className="muted">Photo matching is approximate. Confirm the variant and weights against the supplier sheet and check a spray-out before painting.</p>
          </>
        )}
      </div>
    </section>
  );
}
