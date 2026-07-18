"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import type { OpsState } from "../lib/ops-types";
import {
  averageIncludedConfidence,
  formatDateTime,
  humanize,
  isObservationReviewable,
} from "../lib/ops-helpers";
import { StatusTag } from "./StatusTag";
import { YardCanvas } from "./YardCanvas";

type ReviewQueueViewProps = {
  state: OpsState;
  onApprove: (observationId: string, counts: Record<string, number>, note: string) => void;
  onReturn: (observationId: string, note: string) => void;
};

export function ReviewQueueView({ state, onApprove, onReturn }: ReviewQueueViewProps) {
  const reviewable = state.observations.filter((observation) => isObservationReviewable(observation.reviewStatus));
  const initialObservation = reviewable[0] ?? null;
  const initialFacility = initialObservation ? state.facilities.find((item) => item.id === initialObservation.facilityId) ?? null : null;
  const [observationId, setObservationId] = useState(initialObservation?.id ?? "");
  const observation = reviewable.find((item) => item.id === observationId) ?? reviewable[0] ?? null;
  const facility = observation ? state.facilities.find((item) => item.id === observation.facilityId) ?? null : null;
  const acquisition = observation ? state.acquisitions.find((item) => item.id === observation.acquisitionId) ?? null : null;
  const [counts, setCounts] = useState<Record<string, number>>(() => Object.fromEntries((initialObservation?.zoneCounts ?? []).map((item) => [item.zoneId, item.count])));
  const [reviewNote, setReviewNote] = useState(initialObservation?.reviewNote ?? "");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(initialFacility?.zones.find((zone) => zone.included)?.id ?? null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const total = facility
    ? facility.zones.filter((zone) => zone.included).reduce((sum, zone) => sum + (counts[zone.id] ?? 0), 0)
    : 0;
  const priorTotal = observation?.zoneCounts.filter((item) => facility?.zones.find((zone) => zone.id === item.zoneId)?.included).reduce((sum, item) => sum + item.priorCount, 0) ?? 0;
  const averageConfidence = observation && facility
    ? averageIncludedConfidence(facility, observation)
    : 0;
  const rightsBlocked = acquisition?.rightsStatus === "pending_review" || acquisition?.rightsStatus === "restricted";

  function handleFile(file: File | undefined) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (!file) {
      setPreviewUrl(null);
      setPreviewName(null);
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    setPreviewName(file.name);
  }

  function selectObservation(nextObservationId: string) {
    const nextObservation = reviewable.find((item) => item.id === nextObservationId);
    const nextFacility = nextObservation ? state.facilities.find((item) => item.id === nextObservation.facilityId) : null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewName(null);
    setObservationId(nextObservationId);
    setCounts(Object.fromEntries((nextObservation?.zoneCounts ?? []).map((item) => [item.zoneId, item.count])));
    setReviewNote(nextObservation?.reviewNote ?? "");
    setSelectedZoneId(nextFacility?.zones.find((zone) => zone.included)?.id ?? null);
  }

  function updateCount(zoneId: string, value: number) {
    setCounts((current) => ({ ...current, [zoneId]: Math.max(0, Math.round(value || 0)) }));
    setSelectedZoneId(zoneId);
  }

  if (!observation || !facility) {
    return (
      <section className="view-stack" aria-labelledby="review-empty-title">
        <div className="context-header"><div><p className="eyebrow">Human review</p><h1 id="review-empty-title">Review queue is clear</h1><p>All current fictional observations have been approved or returned.</p></div></div>
        <div className="empty-state"><strong>No review work is waiting.</strong><p>Reset the demo to restore the sample review item.</p></div>
      </section>
    );
  }

  return (
    <section className="view-stack" aria-labelledby="review-title">
      <div className="context-header">
        <div>
          <p className="eyebrow">Human validation queue</p>
          <h1 id="review-title">Approve the observation, not the conclusion</h1>
          <p>Correct zone counts, record quality, and preserve provenance. Signal release remains a separate decision.</p>
        </div>
        <div className="queue-selector">
          <label><span>Queue item</span><select value={observation.id} onChange={(event) => selectObservation(event.target.value)}>{reviewable.map((item) => { const itemFacility = state.facilities.find((facilityItem) => facilityItem.id === item.facilityId); return <option key={item.id} value={item.id}>{itemFacility?.name} · {humanize(item.reviewStatus)}</option>; })}</select></label>
          <StatusTag label={`${reviewable.length} open`} tone="attention" />
        </div>
      </div>

      <div className="review-summary">
        <div><span>Facility</span><strong>{facility.name}</strong><small>{facility.location}</small></div>
        <div><span>Observed</span><strong>{formatDateTime(observation.observedAt)}</strong><small>Prior {formatDateTime(observation.priorObservedAt)}</small></div>
        <div><span>Image quality</span><strong>{observation.imageQualityScore}%</strong><small>Average zone confidence {averageConfidence}%</small></div>
        <div><span>Source rights</span><StatusTag label={acquisition?.rightsStatus ?? "not recorded"} tone={rightsBlocked ? "attention" : "approved"} /><small>{rightsBlocked ? "Export blocked" : "Eligible for local demo export"}</small></div>
      </div>

      <div className="split-workspace review-workspace">
        <article className="surface-panel review-canvas-panel">
          <div className="section-heading">
            <div><p className="section-kicker">Evidence workspace</p><h2>Current capture and zone counts</h2></div>
            <label className="file-action"><input type="file" accept="image/*" onChange={(event) => handleFile(event.target.files?.[0])} /><span>{previewName ? "Replace local preview" : "Attach local preview"}</span></label>
          </div>
          {previewUrl ? (
            <div className="local-preview"><Image src={previewUrl} alt={`Local analyst preview for ${facility.name}`} fill sizes="(max-width: 980px) 100vw, 65vw" unoptimized /><span>LOCAL PREVIEW · NOT SAVED</span></div>
          ) : (
            <YardCanvas facility={facility} selectedZoneId={selectedZoneId} counts={counts} onSelectZone={setSelectedZoneId} compact />
          )}
          <div className="comparison-band">
            <div><span>Prior included count</span><strong>{priorTotal}</strong></div>
            <div><span>Proposed included count</span><strong>{total}</strong></div>
            <div><span>Net change</span><strong>{total - priorTotal > 0 ? "+" : ""}{total - priorTotal}</strong></div>
            <p>Counts are candidates inside included operational zones. Employee parking and other excluded zones remain outside the calculation.</p>
          </div>
        </article>

        <aside className="evidence-rail review-rail">
          <section className="rail-section">
            <div className="section-heading section-heading--compact"><div><p className="section-kicker">Count adjustment</p><h2>Operational zones</h2></div><strong>{total}</strong></div>
            <div className="count-editor">
              {facility.zones.map((zone) => {
                const zoneCount = observation.zoneCounts.find((item) => item.zoneId === zone.id);
                return (
                  <label key={zone.id} className={!zone.included ? "is-excluded" : selectedZoneId === zone.id ? "is-active" : ""}>
                    <span><strong>{zone.label}</strong><small>{zone.included ? `${zoneCount?.confidence ?? zone.confidence}% confidence · prior ${zoneCount?.priorCount ?? zone.priorCount}` : "Excluded from count"}</small></span>
                    <input type="number" min="0" value={counts[zone.id] ?? 0} disabled={!zone.included} onFocus={() => setSelectedZoneId(zone.id)} onChange={(event) => updateCount(zone.id, Number(event.target.value))} aria-label={`${zone.label} candidate count`} />
                  </label>
                );
              })}
            </div>
          </section>
          <section className="rail-section">
            <label className="note-field"><span>Reviewer note</span><textarea rows={6} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
            <dl className="mini-provenance"><div><dt>Model</dt><dd>{observation.modelVersion}</dd></div><div><dt>Created by</dt><dd>{observation.createdBy}</dd></div><div><dt>Acquisition</dt><dd>{acquisition?.id ?? "Missing"}</dd></div></dl>
          </section>
          {rightsBlocked && <p className="rights-warning"><strong>Rights hold</strong>{acquisition?.rightsNote} Internal review can continue, but no customer export is allowed.</p>}
        </aside>
      </div>

      <div className="decision-bar">
        <div><strong>Point-in-time decision</strong><span>Approval records these counts and creates a draft signal. It does not publish or send data.</span></div>
        <button className="secondary-action secondary-action--danger" type="button" onClick={() => onReturn(observation.id, reviewNote)}>Return observation</button>
        <button className="primary-action" type="button" onClick={() => onApprove(observation.id, counts, reviewNote)}>Approve observation</button>
      </div>
    </section>
  );
}
