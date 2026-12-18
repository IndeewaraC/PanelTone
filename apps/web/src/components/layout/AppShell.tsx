import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to workspace
      </a>
      <header className="topbar">
        <a className="brand" href="#main" aria-label="PanelTone home">
          <span className="brand-mark" aria-hidden="true">
            P<span>T</span>
          </span>
          <span>
            Panel<span className="brand-light">Tone</span>
          </span>
        </a>
        <nav aria-label="Workspace">
          <a href="#work-order">Work order</a>
          <a href="#vehicle">Vehicle</a>
          <a href="#photos">Photographs</a>
          <a href="#supplier">Paint system</a>
          <a href="#formula">Generate formula</a>
        </nav>
        <span className="status-pill">Paint matching</span>
      </header>
      <main id="main" className="page-container">
        {children}
      </main>
      <footer className="page-footer">PanelTone / Automotive paint matching</footer>
    </>
  );
}
