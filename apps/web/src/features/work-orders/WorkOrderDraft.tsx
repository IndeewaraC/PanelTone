import { SUPPLIER_SYSTEMS } from "@paneltone/shared";
import { VehicleDetails } from "../vehicles/VehicleDetails";
import { PhotoIntake } from "../photos/PhotoIntake";

interface WorkOrderDraftProps {
  workOrderNumber: string;
  onWorkOrderNumberChange: (value: string) => void;
}

export function WorkOrderDraft({ workOrderNumber, onWorkOrderNumberChange }: WorkOrderDraftProps) {
  return (
    <form className="draft-form" onSubmit={(event) => event.preventDefault()}>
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
        <PhotoIntake />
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
      <div className="draft-actions">
        <p>
          <strong>Draft only</strong>
          <br />
          <span className="muted">Matching and saving are not available yet.</span>
        </p>
        <button className="button primary" type="button" disabled>
          Analyse panel
        </button>
      </div>
    </form>
  );
}
