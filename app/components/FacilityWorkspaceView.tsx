"use client";

import { useState } from "react";

import type { Facility, OpsState, OpsView, Zone } from "../lib/ops-types";
import {
  facilityInventory,
  formatDateTime,
  formatPercent,
  humanize,
  isObservationReviewable,
} from "../lib/ops-helpers";
import { StatusTag } from "./StatusTag";
import { YardCanvas } from "./YardCanvas";

type WorkspaceTab = "overview" | "zones" | "observations" | "signals" | "provenance";

type FacilityWorkspaceViewProps = {
  facility: Facility;
  state: OpsState;
  onBack: () => void;
  onNavigate: (view: OpsView) => void;
  onUpdateZone: (facilityId: string, zoneId: string, patch: Partial<Pick<Zone, "label" | "type" | "note" | "included">>) => void;
};

const tabs: Array<{ id: WorkspaceTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "zones", label: "Zones" },
  { id: "observations", label: "Observations" },
  { id: "signals", label: "Signals" },
  { id: "provenance", label: "Provenance" },
];

export function FacilityWorkspaceView({ facility, state, onBack, onNavigate, onUpdateZone }: FacilityWorkspaceViewProps) {
  const [tab, setTab] = useState<WorkspaceTab>("overview");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(facility.zones.find((zone) => zone.included)?.id ?? null);

  const selectedZone = facility.zones.find((zone) => zone.id === selectedZoneId) ?? facility.zones[0];
  const acquisitions = state.acquisitions.filter((item) => item.facilityId === facility.id);
  const observations = state.observations.filter((item) => item.facilityId === facility.id);
  const signals = state.signals.filter((item) => item.facilityId === facility.id);
  const maxTrend = Math.max(...facility.trend.map((point) => point.count), 1);
  const latestObservation = observations.at(0);
  const latestAcquisition = latestObservation
    ? acquisitions.find((item) => item.id === latestObservation.acquisitionId)
    : acquisitions.at(0);
  const selectedCounts = Object.fromEntries((latestObservation?.zoneCounts ?? []).map((item) => [item.zoneId, item.count]));

  return (
    <section className="view-stack" aria-labelledby="workspace-title">
      <button className="back-action" type="button" onClick={onBack}>← Facility registry</button>
      <div className="context-header context-header--facility">
        <div>
          <p className="eyebrow">Facility workspace · Heavy equipment demonstration</p>
          <h1 id="workspace-title">{facility.name}</h1>
          <p>{facility.location} · {humanize(facility.monitoringCadence)} monitoring · {humanize(facility.status)}</p>
        </div>
        <div className="context-actions">
          <div className="observation-note">
            <span>Latest usable observation</span>
            <strong>{formatDateTime(facility.lastObservedAt)}</strong>
            <small>{facility.imageConditions}</small>
          </div>
          <button className="secondary-action" type="button" onClick={() => onNavigate("acquisitions")}>Add acquisition</button>
        </div>
      </div>

      <div className="metric-band" aria-label="Facility estimates">
        <article className="metric"><span className="metric-label">Visible candidates</span><strong>{facilityInventory(facility)}</strong><small>Included operational zones</small></article>
        <article className="metric"><span className="metric-label">30-day inventory</span><strong className={facility.inventoryChange30DayPercent < 0 ? "metric-down" : ""}>{formatPercent(facility.inventoryChange30DayPercent)}</strong><small>Versus fictional baseline</small></article>
        <article className="metric"><span className="metric-label">Weekly completions</span><strong>{facility.modeledWeeklyCompletions.estimate}</strong><small>Modeled {facility.modeledWeeklyCompletions.low} to {facility.modeledWeeklyCompletions.high}</small></article>
        <article className="metric"><span className="metric-label">Weekly shipments</span><strong>{facility.modeledWeeklyShipments.estimate}</strong><small>Modeled {facility.modeledWeeklyShipments.low} to {facility.modeledWeeklyShipments.high}</small></article>
        <article className="metric"><span className="metric-label">Open workflow</span><strong>{observations.filter((item) => isObservationReviewable(item.reviewStatus)).length + signals.filter((item) => item.status === "draft").length}</strong><small>Review and signal decisions</small></article>
      </div>

      <div className="context-tabs" role="tablist" aria-label="Facility workspace sections">
        {tabs.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? "is-active" : ""} onClick={() => setTab(item.id)}>{item.label}</button>
        ))}
      </div>

      {(tab === "overview" || tab === "zones") && (
        <div className="split-workspace">
          <article className="surface-panel yard-panel">
            <YardCanvas facility={facility} selectedZoneId={selectedZoneId} counts={selectedCounts} onSelectZone={setSelectedZoneId} />
            {tab === "overview" && (
              <div className="trend-strip" aria-label="Eight-observation inventory trend">
                <div><p className="section-kicker">Eight usable observations</p><h2>Included candidate trend</h2></div>
                <div className="mini-bars">
                  {facility.trend.map((point) => (
                    <span key={point.observedAt} title={`${point.label}: ${point.count}`}><i style={{ height: `${Math.max(18, point.count / maxTrend * 100)}%` }} /><small>{point.label.replace(/^[A-Za-z]+ /, "")}</small></span>
                  ))}
                </div>
              </div>
            )}
          </article>

          <aside className="evidence-rail">
            <section className="rail-section">
              <div className="section-heading section-heading--compact">
                <div><p className="section-kicker">Selected zone</p><h2>{selectedZone.label}</h2></div>
                <StatusTag label={selectedZone.included ? "Included" : "Excluded"} tone={selectedZone.included ? "approved" : "neutral"} />
              </div>
              {tab === "zones" ? (
                <form className="stacked-form" onSubmit={(event) => event.preventDefault()}>
                  <label><span>Zone label</span><input value={selectedZone.label} onChange={(event) => onUpdateZone(facility.id, selectedZone.id, { label: event.target.value })} /></label>
                  <label><span>Zone type</span><select value={selectedZone.type} onChange={(event) => onUpdateZone(facility.id, selectedZone.id, { type: event.target.value as Zone["type"] })}><option value="completion">Completion</option><option value="quality">Quality hold</option><option value="finished">Finished goods</option><option value="outbound">Outbound</option><option value="excluded">Excluded</option></select></label>
                  <label><span>Inclusion rule</span><select value={selectedZone.included ? "included" : "excluded"} onChange={(event) => onUpdateZone(facility.id, selectedZone.id, { included: event.target.value === "included" })}><option value="included">Include in counts</option><option value="excluded">Exclude from counts</option></select></label>
                  <label><span>Analyst note</span><textarea rows={5} value={selectedZone.note} onChange={(event) => onUpdateZone(facility.id, selectedZone.id, { note: event.target.value })} /></label>
                  <p className="form-hint">Changes are stored in this browser only. Drawing and geometry controls are the next mapping milestone.</p>
                </form>
              ) : (
                <dl className="detail-list">
                  <div><dt>Estimated candidates</dt><dd>{selectedCounts[selectedZone.id] ?? selectedZone.count}</dd></div>
                  <div><dt>Prior count</dt><dd>{selectedZone.priorCount}</dd></div>
                  <div><dt>Zone confidence</dt><dd>{selectedZone.confidence}%</dd></div>
                  <div><dt>Modeled dwell</dt><dd>{selectedZone.dwellDays} days</dd></div>
                  <div className="detail-list__wide"><dt>Interpretation</dt><dd>{selectedZone.note}</dd></div>
                </dl>
              )}
            </section>
            <section className="rail-section">
              <p className="section-kicker">Workflow status</p>
              <ul className="step-list">
                <li className="is-complete"><span>1</span><div><strong>Facility registered</strong><small>{facility.zones.length} zones configured</small></div></li>
                <li className={latestAcquisition ? "is-complete" : ""}><span>2</span><div><strong>Acquisition recorded</strong><small>{latestAcquisition ? humanize(latestAcquisition.status) : "Not started"}</small></div></li>
                <li className={latestObservation?.reviewStatus === "approved" ? "is-complete" : "is-active"}><span>3</span><div><strong>Observation reviewed</strong><small>{latestObservation ? humanize(latestObservation.reviewStatus) : "Not started"}</small></div></li>
                <li className={signals.some((item) => item.status === "approved") ? "is-complete" : ""}><span>4</span><div><strong>Signal approved</strong><small>{signals.filter((item) => item.status === "approved").length} approved</small></div></li>
              </ul>
            </section>
          </aside>
        </div>
      )}

      {tab === "observations" && (
        <div className="surface-panel table-panel">
          <div className="section-heading"><div><p className="section-kicker">Point-in-time records</p><h2>Observation history</h2></div><button className="primary-action" type="button" onClick={() => onNavigate("review")}>Open review queue</button></div>
          <div className="table-scroll"><table className="data-table"><thead><tr><th>Observed</th><th>Status</th><th>Included count</th><th>Quality</th><th>Model</th><th>Reviewer</th></tr></thead><tbody>{observations.map((observation) => <tr key={observation.id}><td>{formatDateTime(observation.observedAt)}</td><td><StatusTag label={observation.reviewStatus} tone={observation.reviewStatus === "approved" ? "approved" : observation.reviewStatus === "needs_review" ? "attention" : "neutral"} /></td><td>{observation.totalIncludedCount}</td><td>{observation.imageQualityScore}%</td><td>{observation.modelVersion}</td><td>{observation.reviewedBy ?? "Unassigned"}</td></tr>)}</tbody></table></div>
        </div>
      )}

      {tab === "signals" && (
        <div className="surface-panel table-panel">
          <div className="section-heading"><div><p className="section-kicker">Reviewable journal</p><h2>Facility signals</h2></div><button className="primary-action" type="button" onClick={() => onNavigate("signals")}>Open signal ledger</button></div>
          <div className="signal-list">{signals.map((signal) => <article key={signal.id}><div><StatusTag label={signal.status} tone={signal.status === "approved" ? "approved" : "attention"} /><small>{humanize(signal.type)} · {formatDateTime(signal.generatedAt)}</small></div><h3>{signal.title}</h3><p>{signal.summary}</p><strong>{signal.priorValue} → {signal.currentValue} {signal.unit}</strong></article>)}</div>
        </div>
      )}

      {tab === "provenance" && (
        <div className="surface-panel provenance-grid">
          <div><p className="section-kicker">Source record</p><h2>Latest acquisition</h2><dl className="detail-list"><div><dt>Provider</dt><dd>{latestAcquisition?.providerLabel ?? "None"}</dd></div><div><dt>Source</dt><dd>{latestAcquisition ? humanize(latestAcquisition.source) : "None"}</dd></div><div><dt>Rights state</dt><dd>{latestAcquisition ? humanize(latestAcquisition.rightsStatus) : "Not recorded"}</dd></div><div><dt>Resolution</dt><dd>{latestAcquisition ? `${latestAcquisition.requestedResolutionCm} cm` : "Not recorded"}</dd></div><div className="detail-list__wide"><dt>Rights note</dt><dd>{latestAcquisition?.rightsNote ?? "No acquisition record"}</dd></div></dl></div>
          <div><p className="section-kicker">Human accountability</p><h2>Latest observation</h2><dl className="detail-list"><div><dt>Created by</dt><dd>{latestObservation?.createdBy ?? "None"}</dd></div><div><dt>Reviewed by</dt><dd>{latestObservation?.reviewedBy ?? "Pending"}</dd></div><div><dt>Reviewed at</dt><dd>{formatDateTime(latestObservation?.reviewedAt ?? null)}</dd></div><div><dt>Model version</dt><dd>{latestObservation?.modelVersion ?? "None"}</dd></div><div className="detail-list__wide"><dt>Review note</dt><dd>{latestObservation?.reviewNote ?? "No observation record"}</dd></div></dl></div>
        </div>
      )}
    </section>
  );
}
