import type { OpsState, OpsView } from "../lib/ops-types";
import {
  facilityInventory,
  formatDateTime,
  formatShortDate,
  humanize,
  isObservationReviewable,
} from "../lib/ops-helpers";
import { CoverageMap } from "./CoverageMap";
import { StatusTag } from "./StatusTag";

type OverviewViewProps = {
  state: OpsState;
  onNavigate: (view: OpsView) => void;
  onOpenFacility: (facilityId: string) => void;
};

export function OverviewView({ state, onNavigate, onOpenFacility }: OverviewViewProps) {
  const activeFacilities = state.facilities.filter((facility) => facility.status !== "awaiting_capture").length;
  const reviewItems = state.observations.filter((observation) => isObservationReviewable(observation.reviewStatus));
  const draftSignals = state.signals.filter((signal) => signal.status === "draft");
  const dueAcquisitions = state.acquisitions.filter((acquisition) =>
    ["planned", "requested", "scheduled"].includes(acquisition.status),
  );
  const usableObservations = state.observations.filter((observation) => observation.reviewStatus === "approved").length;
  const rightsExceptions = state.acquisitions.filter((acquisition) =>
    ["pending_review", "restricted"].includes(acquisition.rightsStatus),
  );

  return (
    <section className="view-stack" aria-labelledby="overview-title">
      <div className="context-header">
        <div>
          <p className="eyebrow">Pilot operations workspace</p>
          <h1 id="overview-title">Today&apos;s operating board</h1>
          <p>Move each fictional capture through review, signal approval, and a customer-scoped export.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => onNavigate("review")}>
          Open next review
        </button>
      </div>

      <div className="metric-band" aria-label="Operations summary">
        <article className="metric">
          <span className="metric-label">Active facilities</span>
          <strong>{activeFacilities}</strong>
          <small>{state.facilities.length} configured in the demo registry</small>
        </article>
        <article className="metric">
          <span className="metric-label">Acquisitions due</span>
          <strong>{dueAcquisitions.length}</strong>
          <small>Planned, requested, or scheduled</small>
        </article>
        <article className="metric metric--attention">
          <span className="metric-label">Needs human review</span>
          <strong>{reviewItems.length}</strong>
          <small>Approval is required before signals advance</small>
        </article>
        <article className="metric">
          <span className="metric-label">Draft signals</span>
          <strong>{draftSignals.length}</strong>
          <small>Separate approval gate</small>
        </article>
        <article className="metric">
          <span className="metric-label">Usable coverage</span>
          <strong>{usableObservations}/{state.facilities.length}</strong>
          <small>Approved demo observations</small>
        </article>
      </div>

      <div className="signal-chain" aria-label="Signal chain: how a capture becomes a customer record">
        <div className="signal-chain__step">
          <span className="signal-chain__index">01 · OBSERVED</span>
          <strong>Rights-cleared capture</strong>
          <p>Every record begins with a fictional acquisition whose rights state is tracked before anything is counted.</p>
          <span className="signal-chain__count"><b>{state.acquisitions.length}</b> acquisition records</span>
        </div>
        <div className="signal-chain__step">
          <span className="signal-chain__index">02 · REVIEWED</span>
          <strong>Human-verified counts</strong>
          <p>An analyst approves zone counts against the capture. Nothing enters the ledger on model output alone.</p>
          <span className="signal-chain__count"><b>{usableObservations}</b> approved · {reviewItems.length} in queue</span>
        </div>
        <div className="signal-chain__step">
          <span className="signal-chain__index">03 · SIGNALED</span>
          <strong>Interpretation as a decision</strong>
          <p>Signals carry their own approval gate, so an observation and its meaning are never the same act.</p>
          <span className="signal-chain__count"><b>{state.signals.filter((signal) => signal.status === "approved").length}</b> approved · {draftSignals.length} draft</span>
        </div>
        <div className="signal-chain__step">
          <span className="signal-chain__index">04 · DELIVERED</span>
          <strong>Customer-scoped export</strong>
          <p>Entitlements and rights checks decide exactly which fields a given customer may receive. Never imagery.</p>
          <span className="signal-chain__count"><b>{state.exportJobs.length}</b> local exports generated</span>
        </div>
      </div>

      <div className="split-workspace split-workspace--overview">
        <article className="surface-panel">
          <div className="section-heading">
            <div>
              <p className="section-kicker">Portfolio workflow</p>
              <h2>Work in motion</h2>
            </div>
            <button className="text-action" type="button" onClick={() => onNavigate("facilities")}>Open registry</button>
          </div>
          <div className="editorial-index">
            {state.facilities.map((facility) => {
              const acquisition = state.acquisitions.find((item) => item.facilityId === facility.id);
              const observation = state.observations.find((item) => item.facilityId === facility.id);
              return (
                <button className="editorial-row" type="button" key={facility.id} onClick={() => onOpenFacility(facility.id)}>
                  <span className="editorial-row__identity">
                    <strong>{facility.name}</strong>
                    <small>{facility.location} · {humanize(facility.monitoringCadence)}</small>
                  </span>
                  <span>
                    <small>Current count</small>
                    <strong>{facilityInventory(facility)}</strong>
                  </span>
                  <span>
                    <small>Latest observation</small>
                    <strong>{formatShortDate(facility.lastObservedAt)}</strong>
                  </span>
                  <span>
                    <small>Workflow state</small>
                    <StatusTag
                      label={observation?.reviewStatus ?? acquisition?.status ?? facility.status}
                      tone={observation && isObservationReviewable(observation.reviewStatus) ? "attention" : facility.status === "monitoring" ? "approved" : "info"}
                    />
                  </span>
                  <span className="row-arrow" aria-hidden="true">→</span>
                </button>
              );
            })}
          </div>
        </article>

        <aside className="evidence-rail" aria-label="Operating exceptions">
          <section className="rail-section">
            <div className="section-heading section-heading--compact">
              <div><p className="section-kicker">Priority queue</p><h2>Review now</h2></div>
              <span>{reviewItems.length}</span>
            </div>
            {reviewItems.length ? reviewItems.map((observation) => {
              const facility = state.facilities.find((item) => item.id === observation.facilityId);
              return (
                <button className="rail-action-row" type="button" key={observation.id} onClick={() => onNavigate("review")}>
                  <span><strong>{facility?.name}</strong><small>{formatDateTime(observation.observedAt)}</small></span>
                  <StatusTag label="Needs review" tone="attention" />
                </button>
              );
            }) : <p className="empty-copy">No observations are waiting for review.</p>}
          </section>

          <section className="rail-section">
            <div className="section-heading section-heading--compact">
              <div><p className="section-kicker">Rights controls</p><h2>Export blockers</h2></div>
              <span>{rightsExceptions.length}</span>
            </div>
            <ul className="plain-list">
              {rightsExceptions.map((acquisition) => {
                const facility = state.facilities.find((item) => item.id === acquisition.facilityId);
                return <li key={acquisition.id}><strong>{facility?.name}</strong><span>{humanize(acquisition.rightsStatus)} · {acquisition.rightsNote}</span></li>;
              })}
            </ul>
          </section>

          <section className="rail-section methodology-note">
            <p className="section-kicker">Product boundary</p>
            <h2>Visible inventory is observed. Production is modeled.</h2>
            <p>Source imagery stays private. Only human-reviewed, rights-cleared, irreversible demo records can enter a generated customer package.</p>
          </section>
        </aside>
      </div>

      <article className="surface-panel map-panel" aria-labelledby="coverage-map-title">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Demonstration footprint</p>
            <h2 id="coverage-map-title">Fictional coverage map</h2>
          </div>
          <button className="text-action" type="button" onClick={() => onNavigate("facilities")}>Open registry</button>
        </div>
        <CoverageMap facilities={state.facilities} onOpenFacility={onOpenFacility} />
      </article>
    </section>
  );
}
