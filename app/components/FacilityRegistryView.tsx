"use client";

import { useMemo, useState } from "react";

import type { FacilityStatus, OpsState } from "../lib/ops-types";
import { formatShortDate, humanize } from "../lib/ops-helpers";
import { StatusTag } from "./StatusTag";

type FacilityRegistryViewProps = {
  state: OpsState;
  onOpenFacility: (facilityId: string) => void;
  onAddFacility: (name: string, location: string) => void;
};

export function FacilityRegistryView({ state, onOpenFacility, onAddFacility }: FacilityRegistryViewProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | FacilityStatus>("all");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");

  const visibleFacilities = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.facilities.filter((facility) => {
      const matchesStatus = status === "all" || facility.status === status;
      const matchesQuery = !needle || `${facility.name} ${facility.location}`.toLowerCase().includes(needle);
      return matchesStatus && matchesQuery;
    });
  }, [query, state.facilities, status]);

  function submitFacility(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !location.trim()) return;
    onAddFacility(name.trim(), location.trim());
    setName("");
    setLocation("");
    setShowForm(false);
  }

  return (
    <section className="view-stack" aria-labelledby="registry-title">
      <div className="context-header">
        <div>
          <p className="eyebrow">Facility registry</p>
          <h1 id="registry-title">Define what can be observed</h1>
          <p>Track site scope, zone setup, cadence, review work, and acquisition rights in one operational index.</p>
        </div>
        <button className="primary-action" type="button" onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Close form" : "Add demo facility"}
        </button>
      </div>

      {showForm && (
        <form className="inline-form" onSubmit={submitFacility}>
          <label>
            <span>Facility name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Example Equipment Yard" required />
          </label>
          <label>
            <span>Location</span>
            <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City, State" required />
          </label>
          <div className="form-note">
            <strong>Prototype behavior</strong>
            <span>Adds a local fictional record with starter zones. It does not contact a site or place an imagery order.</span>
          </div>
          <button className="primary-action" type="submit">Create local record</button>
        </form>
      )}

      <div className="filter-bar">
        <label className="search-field">
          <span className="sr-only">Search facilities</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search facility or location" />
        </label>
        <label className="select-field">
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as "all" | FacilityStatus)}>
            <option value="all">All statuses</option>
            <option value="monitoring">Monitoring</option>
            <option value="awaiting_capture">Awaiting capture</option>
            <option value="quality_review">Quality review</option>
          </select>
        </label>
        <p>{visibleFacilities.length} of {state.facilities.length} facilities</p>
      </div>

      <div className="surface-panel registry-panel">
        <div className="registry-header" aria-hidden="true">
          <span>Facility</span><span>Monitoring</span><span>Zone setup</span><span>Latest usable</span><span>Next acquisition</span><span>Rights</span><span />
        </div>
        <div className="editorial-index">
          {visibleFacilities.map((facility) => {
            const acquisitions = state.acquisitions.filter((item) => item.facilityId === facility.id);
            const nextAcquisition = acquisitions.find((item) => ["planned", "requested", "scheduled"].includes(item.status));
            const latestAcquisition = acquisitions.at(0);
            return (
              <button className="registry-row" type="button" key={facility.id} onClick={() => onOpenFacility(facility.id)}>
                <span className="editorial-row__identity"><strong>{facility.name}</strong><small>{facility.location}</small></span>
                <span><StatusTag label={facility.status} tone={facility.status === "monitoring" ? "approved" : facility.status === "quality_review" ? "attention" : "info"} /><small>{humanize(facility.monitoringCadence)}</small></span>
                <span><strong>{facility.zones.filter((zone) => zone.included).length} included</strong><small>{facility.zones.length} total zones</small></span>
                <span><strong>{formatShortDate(facility.lastObservedAt)}</strong><small>{facility.imageConditions}</small></span>
                <span><strong>{nextAcquisition ? formatShortDate(nextAcquisition.captureWindowStart) : "None planned"}</strong><small>{nextAcquisition ? humanize(nextAcquisition.status) : "Create acquisition"}</small></span>
                <span><StatusTag label={latestAcquisition?.rightsStatus ?? "not recorded"} tone={latestAcquisition?.rightsStatus === "pending_review" || latestAcquisition?.rightsStatus === "restricted" ? "attention" : "neutral"} /></span>
                <span className="row-arrow" aria-hidden="true">→</span>
              </button>
            );
          })}
        </div>
        {!visibleFacilities.length && <p className="empty-copy empty-copy--padded">No facilities match this filter.</p>}
      </div>
    </section>
  );
}
