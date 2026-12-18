import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { PHOTO_LIMITS, SUPPLIER_SYSTEMS, vehicleSchema } from "@paneltone/shared";
import type { AnalysisStatus, PanelAnalysisResult } from "@paneltone/shared";
import { VehicleDetails } from "../vehicles/VehicleDetails";
import { PhotoIntake } from "../photos/PhotoIntake";
import { prepareAnalysisPhotos } from "../analysis/prepare-photos";
import { analysePanel, getAnalysisStatus } from "../../lib/api";
import { appendVersion, downloadArchive, openArchive, restorePhotos, workOrderNumberSchema } from "./work-order-archive";
import type { SavedVersion, WorkOrderArchive } from "./work-order-archive";

import { FormulaGenerator } from "./FormulaGenerator";
import { emptyMix } from "./mix";
import type { Mix } from "./mix";

const hostedWorkspace = import.meta.env.MODE === "hosted";

interface WorkOrderDraftProps {
  workOrderNumber: string;
  onWorkOrderNumberChange: (value: string) => void;
}

export function WorkOrderDraft({ workOrderNumber, onWorkOrderNumberChange }: WorkOrderDraftProps) {
  const [mix, setMix] = useState<Mix>(emptyMix);
  const [mixBusy, setMixBusy] = useState(false);
  const [supplierId, setSupplierId] = useState<string>(SUPPLIER_SYSTEMS[0].id);
  const [mixKey, setMixKey] = useState(0);

  function invalidateMix() {
    setMix((current) => ({ ...current, generatedVariant: undefined }));
    setMixKey((key) => key + 1);
  }

  const formRef = useRef<HTMLFormElement>(null);
  const [archive, setArchive] = useState<WorkOrderArchive | null>(null);
  const [loadedVersion, setLoadedVersion] = useState<SavedVersion | null>(null);
  const [draftKey, setDraftKey] = useState(0);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveMessage, setArchiveMessage] = useState("");
  const [archiveError, setArchiveError] = useState("");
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
    if (hostedWorkspace || isAnalysing || mixBusy) return;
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

  function restoreVersion(order: WorkOrderArchive, version: SavedVersion) {
    const photos = restorePhotos(order, version);
    setArchive(order);
    setLoadedVersion(version);
    onWorkOrderNumberChange(order.workOrderNumber);
    setFiles(photos);
    setMix(version.mix ?? emptyMix);
    setSupplierId(version.supplierSystemId);
    setMixKey((key) => key + 1);
    setResult(version.analysis ?? null);
    setError("");
    setArchiveError("");
    setDraftKey((key) => key + 1);
    setArchiveMessage(`Opened ${order.workOrderNumber}, version ${version.version}.`);
  }

  async function importOrder(event: ChangeEvent<HTMLInputElement>) {
    event.stopPropagation();
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setArchiveBusy(true);
    setArchiveMessage("");
    setArchiveError("");
    try {
      const order = await openArchive(file);
      restoreVersion(order, order.versions.at(-1)!);
    } catch (failure) {
      setArchiveError(failure instanceof Error ? failure.message : "Could not open this file.");
    } finally {
      setArchiveBusy(false);
    }
  }

  function openVersion(event: ChangeEvent<HTMLSelectElement>) {
    event.stopPropagation();
    const version = archive?.versions[Number(event.currentTarget.value) - 1];
    if (!archive || !version) return;
    try {
      restoreVersion(archive, version);
    } catch (failure) {
      setArchiveMessage("");
      setArchiveError(failure instanceof Error ? failure.message : "Could not open this version.");
    }
  }

  function newOrder() {
    setArchive(null);
    setLoadedVersion(null);
    onWorkOrderNumberChange("");
    setFiles([]);
    setMix(emptyMix);
    setSupplierId(SUPPLIER_SYSTEMS[0].id);
    setMixKey((key) => key + 1);
    setResult(null);
    setError("");
    setArchiveError("");
    setArchiveMessage("");
    setDraftKey((key) => key + 1);
  }

  async function saveOrder() {
    const form = formRef.current;
    if (!form?.reportValidity()) return;
    setArchiveMessage("");
    setArchiveError("");
    const fields = new FormData(form);
    const number = workOrderNumberSchema.safeParse(workOrderNumber);
    const vehicle = vehicleSchema.safeParse({
      year: Number(fields.get("vehicleYear")),
      brand: fields.get("vehicleBrand"),
      model: fields.get("vehicleModel"),
    });
    const supplier = SUPPLIER_SYSTEMS.find((item) => item.id === fields.get("supplierSystemId"));
    const country = fields.get("countryCode");
    if (!number.success || !vehicle.success || !supplier || typeof country !== "string") {
      setArchiveError("Enter the work-order number, vehicle details and paint system.");
      return;
    }
    if (files.length < PHOTO_LIMITS.min || files.length > PHOTO_LIMITS.max) {
      setArchiveError(`Add ${PHOTO_LIMITS.min}–${PHOTO_LIMITS.max} photographs before saving.`);
      return;
    }
    setArchiveBusy(true);
    try {
      const order = await appendVersion(
        archive,
        number.data,
        { vehicle: vehicle.data, countryCode: country, supplierSystemId: supplier.id },
        files,
        result ?? undefined,
        mix,
      );
      downloadArchive(order);
      setArchive(order);
      setLoadedVersion(order.versions.at(-1)!);
      onWorkOrderNumberChange(order.workOrderNumber);
      setArchiveMessage(`Downloaded ${order.workOrderNumber}, version ${order.versions.length}.`);
    } catch (failure) {
      setArchiveError(failure instanceof Error ? failure.message : "Could not save this version.");
    } finally {
      setArchiveBusy(false);
    }
  }

  return (
    <form
      ref={formRef}
      className="draft-form"
      onSubmit={submitReview}
      onChange={() => {
        invalidateMix();
        setResult(null);
        setError("");
      }}
    >
      <fieldset className="draft-fields" disabled={isAnalysing || archiveBusy || mixBusy}>
        <section className="card" aria-label="Work-order files">
          <h2>Work-order files</h2>
          <p className="muted">Open the latest JSON file to continue a work order. Opening a file or choosing a version replaces the current draft.</p>
          <div className="capture-actions">
            <label className="button secondary file-button">
              Open work-order JSON
              <input className="file-input" type="file" accept=".json,application/json" onChange={importOrder} />
            </label>
            {archive && (
              <button className="button secondary" type="button" onClick={newOrder}>
                New work order
              </button>
            )}
          </div>
          {archive && (
            <label>
              Version history
              <select value={loadedVersion?.version} onChange={openVersion}>
                {[...archive.versions].reverse().map((version) => (
                  <option key={version.version} value={version.version}>
                    Version {version.version} · {new Date(version.savedAt).toLocaleString()}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>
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
              readOnly={Boolean(archive)}
              maxLength={64}
              autoComplete="off"
              aria-describedby="work-order-number-help"
              required
            />
          </label>
          <p className="muted" id="work-order-number-help">
            Use your workshop’s job reference. Saved versions remain under that work order.
          </p>
        </section>
        <section className="card" id="vehicle">
          <div className="section-heading">
            <span className="step-number">02</span>
            <h2>Vehicle details</h2>
          </div>
          <VehicleDetails key={draftKey} vehicle={loadedVersion?.vehicle} />
        </section>
        <section className="card" id="photos">
          <div className="section-heading">
            <span className="step-number">03</span>
            <h2>Panel photographs</h2>
          </div>
          <PhotoIntake
            key={draftKey}
            files={files}
            onFilesChange={(photos) => {
              setFiles(photos);
              invalidateMix();
              setResult(null);
              setError("");
            }}
          />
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
                key={draftKey}
                name="countryCode"
                defaultValue={loadedVersion?.countryCode ?? "CA"}
                minLength={2}
                maxLength={2}
                pattern="[A-Z]{2}"
                title="Two uppercase letters, such as CA"
                required
              />
            </label>
            <label>
              Supplier system
              <select
                key={draftKey}
                name="supplierSystemId"
                value={supplierId}
                onChange={(event) => {
                  setSupplierId(event.target.value);
                  setMix((current) => ({ ...current, recipe: "", revision: "", generatedVariant: undefined }));
                }}
              >
                {SUPPLIER_SYSTEMS.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="muted">
            Select your paint system before adding its formula. Changing systems clears the supplier rows and revision.
          </p>
        </section>
        <FormulaGenerator
          key={mixKey}
          files={files}
          mix={mix}
          update={setMix}
          busy={setMixBusy}
          supplier={SUPPLIER_SYSTEMS.find((item) => item.id === supplierId)!.name}
        />
        <div className="draft-actions">
          <p className="muted">Each download contains every saved version and its photographs.</p>
          <button className="button primary" type="button" onClick={saveOrder}>
            {archiveBusy ? "Working…" : archive ? "Save new version" : "Save work order"}
          </button>
        </div>
        {hostedWorkspace ? (
          <p className="muted">
            AI photo review is available in the local workspace.
          </p>
        ) : (
          <div className="draft-actions">
            <p>
              <strong>Local AI photo review</strong>
              <br />
              <span className="muted">
                OpenAI API usage is billed to your project.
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
      {archiveMessage && <p role="status">{archiveMessage}</p>}
      {archiveError && <p className="error-message" role="alert">{archiveError}</p>}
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
            This assesses your photographs. Use the formula generator for supplier weights.
          </p>
        </section>
      )}
    </form>
  );
}
