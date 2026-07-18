"use client";

import { useMemo, useState } from "react";

import type { EntitledField, ExportFormat, OpsState } from "../lib/ops-types";
import {
  csvCell,
  downloadFile,
  finishedInventoryForObservation,
  formatDateTime,
  formatShortDate,
  humanize,
  localExportFormats,
  rightsPermitPrototypeExport,
  type LocalExportFormat,
} from "../lib/ops-helpers";
import { StatusTag } from "./StatusTag";

export type GeneratedExportInput = {
  customerId: string;
  format: Extract<ExportFormat, "csv" | "json">;
  facilityIds: string[];
  observationIds: string[];
  fields: EntitledField[];
  fileName: string;
};

type ExportComposerViewProps = {
  state: OpsState;
  onRecordExport: (input: GeneratedExportInput) => void;
};

export function ExportComposerView({ state, onRecordExport }: ExportComposerViewProps) {
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const customer = state.customers.find((item) => item.id === customerId) ?? state.customers[0];
  const availableFormats = localExportFormats(customer?.deliveryFormats ?? []);
  const [format, setFormat] = useState<LocalExportFormat | "">(availableFormats[0] ?? "");
  const [facilityIds, setFacilityIds] = useState<string[]>(customer?.facilityEntitlements ?? []);
  const [fields, setFields] = useState<EntitledField[]>(customer?.fieldEntitlements ?? []);
  const [generatedFile, setGeneratedFile] = useState<string | null>(null);

  const eligibleRecords = useMemo(() => {
    return state.observations.flatMap((observation) => {
      if (observation.reviewStatus !== "approved" || !facilityIds.includes(observation.facilityId)) return [];
      const acquisition = state.acquisitions.find((item) => item.id === observation.acquisitionId);
      if (!acquisition || !rightsPermitPrototypeExport(acquisition.rightsStatus)) return [];
      const facility = state.facilities.find((item) => item.id === observation.facilityId);
      if (!facility) return [];
      const approvedSignals = state.signals.filter((signal) => signal.observationId === observation.id && signal.status === "approved");
      return [{ observation, acquisition, facility, approvedSignals }];
    });
  }, [facilityIds, state.acquisitions, state.facilities, state.observations, state.signals]);

  const blockedFacilities = facilityIds.filter((facilityId) => {
    const observations = state.observations.filter((item) => item.facilityId === facilityId);
    return !observations.some((observation) => {
      const acquisition = state.acquisitions.find((item) => item.id === observation.acquisitionId);
      return observation.reviewStatus === "approved" && acquisition && rightsPermitPrototypeExport(acquisition.rightsStatus);
    });
  });

  if (!customer) {
    return <section className="empty-state"><strong>No demo customers configured.</strong></section>;
  }

  function toggleFacility(facilityId: string) {
    setFacilityIds((current) => current.includes(facilityId) ? current.filter((id) => id !== facilityId) : [...current, facilityId]);
    setGeneratedFile(null);
  }

  function selectCustomer(nextCustomerId: string) {
    const nextCustomer = state.customers.find((item) => item.id === nextCustomerId);
    setCustomerId(nextCustomerId);
    setFacilityIds(nextCustomer?.facilityEntitlements ?? []);
    setFields(nextCustomer?.fieldEntitlements ?? []);
    setFormat(localExportFormats(nextCustomer?.deliveryFormats ?? [])[0] ?? "");
    setGeneratedFile(null);
  }

  function toggleField(field: EntitledField) {
    setFields((current) => current.includes(field) ? current.filter((id) => id !== field) : [...current, field]);
    setGeneratedFile(null);
  }

  function buildRecord(record: (typeof eligibleRecords)[number]): Record<string, string | number> {
    const output: Record<string, string | number> = {
      observation_id: record.observation.id,
      observed_at: record.observation.observedAt,
    };
    if (fields.includes("facility_metadata")) {
      output.facility_id = record.facility.id;
      output.facility_name = record.facility.name;
      output.location = record.facility.location;
    }
    if (fields.includes("finished_inventory")) output.finished_inventory = finishedInventoryForObservation(record.facility, record.observation);
    if (fields.includes("inventory_change")) output.inventory_change_30_day_percent = record.facility.inventoryChange30DayPercent;
    if (fields.includes("zone_counts")) output.zone_counts = record.observation.zoneCounts.filter((count) => record.facility.zones.find((zone) => zone.id === count.zoneId)?.included).map((count) => `${count.zoneId}:${count.count}`).join(";");
    if (fields.includes("confidence")) output.image_quality_score = record.observation.imageQualityScore;
    if (fields.includes("signal_events")) output.approved_signals = record.approvedSignals.map((signal) => signal.title).join(";");
    if (fields.includes("modeled_completions")) output.modeled_weekly_completions = record.facility.modeledWeeklyCompletions.estimate;
    if (fields.includes("modeled_shipments")) output.modeled_weekly_shipments = record.facility.modeledWeeklyShipments.estimate;
    if (fields.includes("observation_quality")) output.image_conditions = record.facility.imageConditions;
    return output;
  }

  function generateExport() {
    if (!eligibleRecords.length || !fields.length || !format || !availableFormats.includes(format)) return;
    const records = eligibleRecords.map(buildRecord);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = `yardsignal-${customer.id}-${dateStamp}.${format}`;
    if (format === "json") {
      downloadFile(fileName, JSON.stringify({ prototype: true, customer: customer.name, generatedAt: new Date().toISOString(), records }, null, 2), "application/json");
    } else {
      const headers = Array.from(new Set(records.flatMap((record) => Object.keys(record))));
      const csv = [headers.map(csvCell).join(","), ...records.map((record) => headers.map((header) => csvCell(record[header] ?? "")).join(","))].join("\n");
      downloadFile(fileName, csv, "text/csv");
    }
    onRecordExport({
      customerId: customer.id,
      format,
      facilityIds: Array.from(new Set(eligibleRecords.map((record) => record.facility.id))),
      observationIds: eligibleRecords.map((record) => record.observation.id),
      fields,
      fileName,
    });
    setGeneratedFile(fileName);
  }

  return (
    <section className="view-stack" aria-labelledby="exports-title">
      <div className="context-header">
        <div>
          <p className="eyebrow">Controlled customer exports</p>
          <h1 id="exports-title">Package approved records, never source imagery</h1>
          <p>Load the fictional customer entitlement, run approval and rights checks, preview records, then generate a local file.</p>
        </div>
        <StatusTag label="No sending or publishing" tone="attention" />
      </div>

      <div className="export-steps" aria-label="Export workflow">
        <span className="is-complete"><b>1</b>Select customer</span><span className="is-complete"><b>2</b>Load entitlement</span><span className="is-complete"><b>3</b>Run rights checks</span><span><b>4</b>Preview records</span><span><b>5</b>Generate local file</span>
      </div>

      <div className="split-workspace export-workspace">
        <article className="surface-panel export-composer">
          <div className="section-heading"><div><p className="section-kicker">Package composer</p><h2>Customer scope</h2></div><StatusTag label={customer.status} tone="info" /></div>
          <label className="wide-field"><span>Fictional customer</span><select value={customer.id} onChange={(event) => selectCustomer(event.target.value)}>{state.customers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <div className="entitlement-grid">
            <fieldset><legend>Entitled facilities</legend>{customer.facilityEntitlements.map((facilityId) => { const facility = state.facilities.find((item) => item.id === facilityId); return <label key={facilityId}><input type="checkbox" checked={facilityIds.includes(facilityId)} onChange={() => toggleFacility(facilityId)} /><span><strong>{facility?.name}</strong><small>{facility?.location}</small></span></label>; })}</fieldset>
            <fieldset><legend>Allowed fields</legend>{customer.fieldEntitlements.map((field) => <label key={field}><input type="checkbox" checked={fields.includes(field)} onChange={() => toggleField(field)} /><span>{humanize(field)}</span></label>)}</fieldset>
          </div>
          <div className="export-controls">
            <label><span>Format</span><select value={format} onChange={(event) => { setFormat(event.target.value as LocalExportFormat); setGeneratedFile(null); }}>{availableFormats.length ? availableFormats.map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>) : <option value="">No supported local format</option>}</select></label>
            <div><span>Records after checks</span><strong>{eligibleRecords.length}</strong></div>
            <button className="primary-action" type="button" disabled={!eligibleRecords.length || !fields.length || !format} onClick={generateExport}>Generate local {format ? format.toUpperCase() : "file"}</button>
          </div>
          {generatedFile && <p className="success-note" role="status"><strong>Generated locally:</strong> {generatedFile}. Nothing was sent or published.</p>}
        </article>

        <aside className="evidence-rail">
          <section className="rail-section"><p className="section-kicker">Loaded entitlement</p><h2>{customer.name}</h2><dl className="detail-list"><div><dt>Segment</dt><dd>{customer.segment}</dd></div><div><dt>Cadence</dt><dd>{humanize(customer.deliveryCadence)}</dd></div><div><dt>Imagery access</dt><dd>Never</dd></div><div><dt>Allowed formats</dt><dd>{customer.deliveryFormats.join(", ").toUpperCase()}</dd></div><div className="detail-list__wide"><dt>Use restriction</dt><dd>{customer.useRestriction}</dd></div></dl></section>
          <section className="rail-section"><p className="section-kicker">Preflight checks</p><ul className="check-list"><li className="is-pass"><strong>Customer entitlement loaded</strong><span>{facilityIds.length} selected facilities</span></li><li className={fields.length ? "is-pass" : "is-fail"}><strong>Allowed fields selected</strong><span>{fields.length} fields</span></li><li className={format ? "is-pass" : "is-fail"}><strong>Supported delivery format</strong><span>{format ? `${format.toUpperCase()} is allowed for this customer` : "No locally supported entitled format"}</span></li><li className={blockedFacilities.length ? "is-fail" : "is-pass"}><strong>Observation and rights eligibility</strong><span>{blockedFacilities.length ? `${blockedFacilities.length} selected facilities blocked or unavailable` : "All selected facilities eligible"}</span></li><li className="is-pass"><strong>Source imagery excluded</strong><span>Numeric and aggregate demo records only</span></li></ul></section>
        </aside>
      </div>

      <div className="surface-panel table-panel">
        <div className="section-heading"><div><p className="section-kicker">Preview</p><h2>Eligible point-in-time records</h2></div><span>{eligibleRecords.length} rows</span></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Facility</th><th>Observed</th><th>Count</th><th>Quality</th><th>Approved signals</th><th>Rights</th></tr></thead><tbody>{eligibleRecords.map((record) => <tr key={record.observation.id}><td><strong>{record.facility.name}</strong><small>{record.facility.location}</small></td><td>{formatShortDate(record.observation.observedAt)}<small>{record.observation.id}</small></td><td>{record.observation.totalIncludedCount}</td><td>{record.observation.imageQualityScore}%</td><td>{record.approvedSignals.length}</td><td><StatusTag label={record.acquisition.rightsStatus} tone="approved" /></td></tr>)}</tbody></table></div>
      </div>

      <div className="surface-panel table-panel export-history">
        <div className="section-heading"><div><p className="section-kicker">Local audit history</p><h2>Generated export records</h2></div><span>{state.exportJobs.length} jobs</span></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Requested</th><th>Customer</th><th>Format</th><th>Records</th><th>Status</th><th>File</th></tr></thead><tbody>{state.exportJobs.map((job) => { const itemCustomer = state.customers.find((item) => item.id === job.customerId); return <tr key={job.id}><td>{formatDateTime(job.requestedAt)}</td><td>{itemCustomer?.name}</td><td>{job.format.toUpperCase()}</td><td>{job.recordCount}</td><td><StatusTag label={job.status} tone={job.status === "completed" ? "approved" : job.status === "failed" ? "attention" : "info"} /></td><td>{job.fileName ?? job.statusNote}</td></tr>; })}</tbody></table></div>
      </div>
    </section>
  );
}
