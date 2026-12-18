import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { WorkOrderDraft } from "../features/work-orders/WorkOrderDraft";
import { ColourPreview } from "../features/paint-matching/ColourPreview";

export function App() {
  const [workOrderNumber, setWorkOrderNumber] = useState("");

  return (
    <AppShell>
      <header className="page-heading">
        <p className="eyebrow">A closer match starts here</p>
        <h1>
          {workOrderNumber.trim() ? `Work order ${workOrderNumber.trim()}` : "New work order"}
        </h1>
        <p>Choose a vehicle and capture the panel from a few different angles.</p>
      </header>
      <div className="workspace-grid">
        <WorkOrderDraft
          workOrderNumber={workOrderNumber}
          onWorkOrderNumberChange={setWorkOrderNumber}
        />
        <aside className="sidebar">
          <ColourPreview />
          <section className="card photo-guide">
            <p className="eyebrow">Before you capture</p>
            <h2>Give colour a fair light.</h2>
            <ol>
              <li>Clean and dry the panel.</li>
              <li>Use even, indirect daylight.</li>
              <li>Include a neutral colour reference card.</li>
              <li>Capture face-on and angled views.</li>
            </ol>
            <p className="muted">
              Final paint selection will need a verified supplier formula and a spray-out check.
            </p>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
