"use client";

import { useState } from "react";

import type {
  AcquisitionRightsStatus,
  AcquisitionSource,
  OpsState,
} from "../lib/ops-types";
import { formatCurrency, formatDateTime, formatShortDate, humanize } from "../lib/ops-helpers";
import { StatusTag } from "./StatusTag";

export type NewAcquisitionInput = {
  facilityId: string;
  providerLabel: string;
  source: AcquisitionSource;
  rightsStatus: AcquisitionRightsStatus;
  captureDate: string;
  requestedResolutionCm: number;
  maximumCloudCoverPercent: number;
  estimatedCostUsd: number;
};

type AcquisitionLedgerViewProps = {
  state: OpsState;
  onCreateAcquisition: (input: NewAcquisitionInput) => void;
};

export function AcquisitionLedgerView({ state, onCreateAcquisition }: AcquisitionLedgerViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [facilityId, setFacilityId] = useState(state.activeFacilityId);
  const [providerLabel, setProviderLabel] = useState("Demo optical provider");
  const [source, setSource] = useState<AcquisitionSource>("demo_archive");
  const [rightsStatus, setRightsStatus] = useState<AcquisitionRightsStatus>("pending_review");
  const [captureDate, setCaptureDate] = useState("2026-07-22");
  const [resolution, setResolution] = useState(50);
  const [cloudCover, setCloudCover] = useState(15);
  const [cost, setCost] = useState(150);

  function submitAcquisition(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCreateAcquisition({
      facilityId,
      providerLabel: providerLabel.trim() || "Demo source",
      source,
      rightsStatus,
      captureDate,
      requestedResolutionCm: resolution,
      maximumCloudCoverPercent: cloudCover,
      estimatedCostUsd: cost,
    });
    setShowForm(false);
  }

  const rightsExceptions = state.acquisitions.filter((item) => item.rightsStatus === "pending_review" || item.rightsStatus === "restricted").length;
  const received = state.acquisitions.filter((item) => ["received", "accepted"].includes(item.status)).length;
  const plannedSpend = state.acquisitions.filter((item) => !item.recordedCostUsd).reduce((sum, item) => sum + item.estimatedCostUsd, 0);

  return (
    <section className="view-stack" aria-labelledby="acquisition-title">
      <div className="context-header">
        <div>
          <p className="eyebrow">Acquisition planning</p>
          <h1 id="acquisition-title">Record the capture before the count</h1>
          <p>Track source, capture window, quality, cost, and rights. This prototype never submits a real provider order.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => setShowForm((value) => !value)}>{showForm ? "Close form" : "Create acquisition"}</button>
      </div>

      <div className="metric-band metric-band--four">
        <article className="metric"><span className="metric-label">Acquisition records</span><strong>{state.acquisitions.length}</strong><small>All fictional</small></article>
        <article className="metric"><span className="metric-label">Received or accepted</span><strong>{received}</strong><small>Ready for review workflow</small></article>
        <article className="metric metric--attention"><span className="metric-label">Rights exceptions</span><strong>{rightsExceptions}</strong><small>Blocks customer export</small></article>
        <article className="metric"><span className="metric-label">Planned demo spend</span><strong>{formatCurrency(plannedSpend)}</strong><small>Fictional planning values</small></article>
      </div>

      {showForm && (
        <form className="acquisition-form" onSubmit={submitAcquisition}>
          <div className="section-heading"><div><p className="section-kicker">Local prototype record</p><h2>Create acquisition</h2></div><StatusTag label="No provider API connected" tone="attention" /></div>
          <label><span>Facility</span><select value={facilityId} onChange={(event) => setFacilityId(event.target.value)}>{state.facilities.map((facility) => <option value={facility.id} key={facility.id}>{facility.name}</option>)}</select></label>
          <label><span>Provider label</span><input value={providerLabel} onChange={(event) => setProviderLabel(event.target.value)} /></label>
          <label><span>Source mode</span><select value={source} onChange={(event) => setSource(event.target.value as AcquisitionSource)}><option value="demo_archive">Demo archive</option><option value="demo_tasking">Demo tasking</option><option value="demo_upload">Demo upload</option></select></label>
          <label><span>Capture date</span><input type="date" value={captureDate} onChange={(event) => setCaptureDate(event.target.value)} /></label>
          <label><span>Resolution, cm</span><input type="number" min="10" max="500" value={resolution} onChange={(event) => setResolution(Number(event.target.value))} /></label>
          <label><span>Maximum cloud cover, %</span><input type="number" min="0" max="100" value={cloudCover} onChange={(event) => setCloudCover(Number(event.target.value))} /></label>
          <label><span>Estimated cost, USD</span><input type="number" min="0" value={cost} onChange={(event) => setCost(Number(event.target.value))} /></label>
          <label><span>Rights state</span><select value={rightsStatus} onChange={(event) => setRightsStatus(event.target.value as AcquisitionRightsStatus)}><option value="pending_review">Pending review</option><option value="demo_only">Demo only</option><option value="derived_data_allowed">Derived data allowed</option><option value="restricted">Restricted</option></select></label>
          <p className="form-hint form-hint--wide">A planned record is not an order confirmation. Provider APIs, credentials, supplier terms, and commercial licenses are intentionally outside this local prototype.</p>
          <button className="primary-action" type="submit">Save planned record</button>
        </form>
      )}

      <div className="surface-panel table-panel">
        <div className="section-heading"><div><p className="section-kicker">Capture ledger</p><h2>Acquisition records</h2></div><p>{rightsExceptions} export blockers require attention</p></div>
        <div className="table-scroll">
          <table className="data-table data-table--acquisitions">
            <thead><tr><th>Facility</th><th>Source</th><th>Capture window</th><th>Resolution</th><th>Estimated / actual</th><th>Rights</th><th>Status</th></tr></thead>
            <tbody>
              {state.acquisitions.map((acquisition) => {
                const facility = state.facilities.find((item) => item.id === acquisition.facilityId);
                const blocked = acquisition.rightsStatus === "pending_review" || acquisition.rightsStatus === "restricted";
                return (
                  <tr key={acquisition.id}>
                    <td><strong>{facility?.name}</strong><small>{acquisition.id}</small></td>
                    <td><strong>{acquisition.providerLabel}</strong><small>{humanize(acquisition.source)}</small></td>
                    <td><strong>{formatShortDate(acquisition.captureWindowStart)}</strong><small>{formatDateTime(acquisition.receivedAt)}</small></td>
                    <td>{acquisition.requestedResolutionCm} cm<small>Cloud max {acquisition.maximumCloudCoverPercent}%</small></td>
                    <td>{formatCurrency(acquisition.estimatedCostUsd)} / {formatCurrency(acquisition.recordedCostUsd)}<small>Fictional demo basis</small></td>
                    <td><StatusTag label={acquisition.rightsStatus} tone={blocked ? "attention" : "approved"} /><small>{acquisition.rightsNote}</small></td>
                    <td><StatusTag label={acquisition.status} tone={acquisition.status === "accepted" ? "approved" : acquisition.status === "received" ? "info" : "neutral"} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
