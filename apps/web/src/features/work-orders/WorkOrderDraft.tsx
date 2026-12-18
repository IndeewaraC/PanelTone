import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { PHOTO_LIMITS, SUPPLIER_SYSTEMS, vehicleSchema } from "@paneltone/shared";
import type { AnalysisStatus, PanelAnalysisResult } from "@paneltone/shared";
import { VehicleDetails } from "../vehicles/VehicleDetails";
import { PhotoIntake } from "../photos/PhotoIntake";
import { prepareAnalysisPhotos } from "../analysis/prepare-photos";
import { analysePanel, getAnalysisStatus } from "../../lib/api";

const hostedWorkspace = import.meta.env.MODE === "hosted";

interface WorkOrderDraftProps {
  workOrderNumber: string;
  onWorkOrderNumberChange: (value: string) => void;
}

export function WorkOrderDraft({ workOrderNumber, onWorkOrderNumberChange }: WorkOrderDraftProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<AnalysisStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [result, setResult] = useState<PanelAnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [isAnalysing, setIsAnalysing] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    if (hostedWorkspace) return;
    const controller = new AbortController();
    getAnalysisStatus(controller.signal)
      .then(setStatus)
      .catch(() => {
        if (!controller.signal.aborted) setStatusFailed(true);
      });
    return () => {
      controller.abort();
      activeRequest.current?.abort();
    };
  }, []);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hostedWorkspace || isAnalysing) return;
    setError("");
    setResult(null);
    if (files.length < PHOTO_LIMITS.min || files.length > PHOTO_LIMITS.max) {
      setError("Add 3–8 panel photographs before running AI review.");
      return;
    }
    const fields = new FormData(event.currentTarget);
    const vehicle = vehicleSchema.safeParse({
      year: Number(fields.get("vehicleYear")),
      brand: fields.get("vehicleBrand"),
      model: fields.get("vehicleModel"),
    });
    if (!vehicle.success) {
      setError("Enter the vehicle year, brand and model.");
      return;
    }
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 110_000);
    setIsAnalysing(true);
    try {
      const imageDataUrls = await prepareAnalysisPhotos(files);
      setResult(await analysePanel({ vehicle: vehicle.data, imageDataUrls }, controller.signal));
    } catch (failure) {
      setError(
        controller.signal.aborted
          ? "The AI review timed out. Please try again."
          : failure instanceof Error
            ? failure.message
            : "The AI review failed. Please try again.",
      );
    } finally {
      window.clearTimeout(timeout);
      activeRequest.current = null;
      setIsAnalysing(false);
    }
  }

  return (
    <form
      className="draft-form"
      onSubmit={submitReview}
      onChange={() => {
        setResult(null);
        setError("");
      }}
    >
      <fieldset className="draft-fields" disabled={isAnalysing}>
        <section className="card" id="work-order">
          <div className="section-heading">
            <span className="step-number">01</span>
            <h2>Work order details</h2>
          </div>
          <label htmlFor="work-order-number">
            Work-order number
            <input
              id="work-order-number"
              name="workOrderNumber"
              type="text"
              value={workOrderNumber}
              onChange={(event) => onWorkOrderNumberChange(event.target.value)}
              placeholder="e.g. WO-00123"
              maxLength={64}
              autoComplete="off"
              aria-describedby="work-order-number-help"
              required
            />
          </label>
          <p className="muted" id="work-order-number-help">
            Enter or edit your workshop's job reference. It applies to this unsaved draft.
          </p>
        </section>
        <section className="card" id="vehicle">
          <div className="section-heading">
            <span className="step-number">02</span>
            <h2>Vehicle details</h2>
          </div>
          <VehicleDetails />
        </section>
        <section className="card" id="photos">
          <div className="section-heading">
            <span className="step-number">03</span>
            <h2>Panel photographs</h2>
          </div>
          <PhotoIntake files={files} onFilesChange={setFiles} />
        </section>
        <section className="card" id="supplier">
          <div className="section-heading">
            <span className="step-number">04</span>
            <h2>Paint system</h2>
          </div>
          <div className="field-grid">
            <label>
              Country code
              <input
                name="countryCode"
                defaultValue="CA"
                minLength={2}
                maxLength={2}
                pattern="[A-Z]{2}"
                title="Two uppercase letters, such as CA"
                required
              />
            </label>
            <label>
              Supplier system
              <select name="supplierSystemId" defaultValue={SUPPLIER_SYSTEMS[0].id}>
                {SUPPLIER_SYSTEMS.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="muted">
            Supplier reference charts and mixing formulas will be connected in the next stage.
          </p>
        </section>
        {hostedWorkspace ? (
          <p className="muted">
            Photos and draft details stay in this browser session. AI photo review is available in
            the local workspace.
          </p>
        ) : (
          <div className="draft-actions">
            <p>
              <strong>Local AI photo review</strong>
              <br />
              <span className="muted">
                OpenAI API usage is billed to your project. This draft is not saved.
              </span>
            </p>
            <button
              className="button primary"
              type="submit"
              disabled={
                isAnalysing || files.length < PHOTO_LIMITS.min || status?.configured === false
              }
            >
              {isAnalysing ? "Reviewing photos…" : "Analyse panel"}
            </button>
          </div>
        )}
      </fieldset>
      {!hostedWorkspace && (
        <p className="muted ai-status" role="status">
          {isAnalysing
            ? "Preparing your photos and waiting for OpenAI. This can take a minute."
            : statusFailed
              ? "The AI service is unavailable. Check that the API is running."
              : status?.configured
                ? `AI review ready · ${status.model}`
                : status
                  ? "Add an OpenAI API key to the server's .env file, then refresh this page."
                  : "Checking AI connection…"}
        </p>
      )}
      {error && (
        <p className="error-message analysis-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <section
          className="card analysis-result"
          aria-label="AI photo assessment"
          aria-live="polite"
        >
          <p className="eyebrow">OpenAI photo review</p>
          <h2>AI photo assessment</h2>
          <p className="muted">Model: {result.model}</p>
          <div className="assessment-text">{result.assessment}</div>
          <p className="muted">
            This assesses your photographs. Verified paint-code matching and supplier mixing
            formulas are still pending.
          </p>
        </section>
      )}
    </form>
  );
}
