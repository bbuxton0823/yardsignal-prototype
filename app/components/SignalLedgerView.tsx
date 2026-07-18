"use client";

import { useMemo, useState } from "react";

import type { OpsState, OpsView, SignalStatus } from "../lib/ops-types";
import { formatDateTime, humanize } from "../lib/ops-helpers";
import { StatusTag } from "./StatusTag";

type SignalLedgerViewProps = {
  state: OpsState;
  onApproveSignal: (signalId: string) => void;
  onNavigate: (view: OpsView) => void;
};

export function SignalLedgerView({ state, onApproveSignal, onNavigate }: SignalLedgerViewProps) {
  const [status, setStatus] = useState<"all" | SignalStatus>("all");
  const [expandedId, setExpandedId] = useState<string | null>(state.signals[0]?.id ?? null);
  const visibleSignals = useMemo(
    () => state.signals.filter((signal) => status === "all" || signal.status === status),
    [state.signals, status],
  );
  const approved = state.signals.filter((signal) => signal.status === "approved").length;
  const drafts = state.signals.length - approved;

  return (
    <section className="view-stack" aria-labelledby="signal-title">
      <div className="context-header">
        <div>
          <p className="eyebrow">Point-in-time signal ledger</p>
          <h1 id="signal-title">Approve what the observation means</h1>
          <p>Signals are a separate interpretation layer. Observation approval recalculates only the related draft inventory signal and preserves unrelated alerts.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => onNavigate("exports")}>Build controlled export</button>
      </div>

      <div className="metric-band metric-band--four">
        <article className="metric"><span className="metric-label">Ledger entries</span><strong>{state.signals.length}</strong><small>All fictional records</small></article>
        <article className="metric"><span className="metric-label">Approved</span><strong>{approved}</strong><small>Eligible for rights checks</small></article>
        <article className="metric metric--attention"><span className="metric-label">Awaiting decision</span><strong>{drafts}</strong><small>Not customer-ready</small></article>
        <article className="metric"><span className="metric-label">Facilities represented</span><strong>{new Set(state.signals.map((signal) => signal.facilityId)).size}</strong><small>Current demo ledger</small></article>
      </div>

      <div className="filter-bar">
        <label className="select-field"><span>Ledger status</span><select value={status} onChange={(event) => setStatus(event.target.value as "all" | SignalStatus)}><option value="all">All signals</option><option value="draft">Draft</option><option value="approved">Approved</option></select></label>
        <p>{visibleSignals.length} entries shown</p>
      </div>

      <div className="surface-panel signal-ledger">
        <div className="signal-ledger__header" aria-hidden="true"><span>Signal</span><span>Observation</span><span>Value</span><span>Confidence</span><span>Status</span><span /></div>
        {visibleSignals.map((signal) => {
          const facility = state.facilities.find((item) => item.id === signal.facilityId);
          const observation = state.observations.find((item) => item.id === signal.observationId);
          const acquisition = observation ? state.acquisitions.find((item) => item.id === observation.acquisitionId) : null;
          const expanded = signal.id === expandedId;
          return (
            <article className={expanded ? "signal-ledger__entry is-expanded" : "signal-ledger__entry"} key={signal.id}>
              <button className="signal-ledger__row" type="button" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : signal.id)}>
                <span><strong>{signal.title}</strong><small>{facility?.name} · {humanize(signal.type)}</small></span>
                <span><strong>{formatDateTime(observation?.observedAt ?? signal.generatedAt)}</strong><small>{signal.observationId}</small></span>
                <span><strong>{signal.priorValue} → {signal.currentValue}</strong><small>{signal.unit}{signal.changePercent !== null ? ` · ${signal.changePercent > 0 ? "+" : ""}${signal.changePercent}%` : ""}</small></span>
                <span><strong>{signal.confidence}%</strong><small>{humanize(signal.severity)}</small></span>
                <span><StatusTag label={signal.status} tone={signal.status === "approved" ? "approved" : "attention"} /></span>
                <span className="row-arrow" aria-hidden="true">{expanded ? "↑" : "↓"}</span>
              </button>
              {expanded && (
                <div className="signal-ledger__detail">
                  <div><p className="section-kicker">Interpretation</p><p>{signal.summary}</p></div>
                  <dl className="detail-list"><div><dt>Generated</dt><dd>{formatDateTime(signal.generatedAt)}</dd></div><div><dt>Approved</dt><dd>{formatDateTime(signal.approvedAt)}</dd></div><div><dt>Approver</dt><dd>{signal.approvedBy ?? "Pending"}</dd></div><div><dt>Acquisition rights</dt><dd>{acquisition ? humanize(acquisition.rightsStatus) : "Missing"}</dd></div></dl>
                  {signal.status === "draft" ? <button className="primary-action" type="button" onClick={() => onApproveSignal(signal.id)}>Approve signal</button> : <StatusTag label="Immutable approved record" tone="approved" />}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
