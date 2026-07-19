"use client";

import { useEffect, useMemo, useState } from "react";

import { demoOpsState } from "../data/demo-ops";
import type {
  Acquisition,
  Facility,
  Observation,
  OpsState,
  OpsView,
  Signal,
  Zone,
} from "../lib/ops-types";
import {
  cloneOpsState,
  isObservationReviewable,
  upsertDraftInventorySignal,
} from "../lib/ops-helpers";
import { AcquisitionLedgerView, type NewAcquisitionInput } from "./AcquisitionLedgerView";
import { ExportComposerView, type GeneratedExportInput } from "./ExportComposerView";
import { FacilityRegistryView } from "./FacilityRegistryView";
import { FacilityWorkspaceView } from "./FacilityWorkspaceView";
import { OpsHeader } from "./OpsHeader";
import { OverviewView } from "./OverviewView";
import { ReviewQueueView } from "./ReviewQueueView";
import { SignalLedgerView } from "./SignalLedgerView";

const storageKey = "yardsignal-ops-demo-v1";

const navLabels: Record<OpsView, string> = {
  overview: "Overview",
  facilities: "Facilities",
  acquisitions: "Acquisitions",
  review: "Review queue",
  signals: "Signal ledger",
  exports: "Controlled exports",
};

function starterZones(facilityId: string): Zone[] {
  return [
    { id: `${facilityId}-completion`, label: "New completion", type: "completion", count: 0, priorCount: 0, confidence: 0, dwellDays: 0, note: "Define the completion-zone rule for this fictional facility.", included: true, position: { x: 4, y: 8, width: 22, height: 34 } },
    { id: `${facilityId}-quality`, label: "Quality hold", type: "quality", count: 0, priorCount: 0, confidence: 0, dwellDays: 0, note: "Define the quality-hold rule for this fictional facility.", included: true, position: { x: 4, y: 48, width: 22, height: 34 } },
    { id: `${facilityId}-finished`, label: "Finished goods", type: "finished", count: 0, priorCount: 0, confidence: 0, dwellDays: 0, note: "Define the primary finished-goods rule for this fictional facility.", included: true, position: { x: 31, y: 8, width: 40, height: 74 } },
    { id: `${facilityId}-outbound`, label: "Outbound staging", type: "outbound", count: 0, priorCount: 0, confidence: 0, dwellDays: 0, note: "Define the outbound-staging rule for this fictional facility.", included: true, position: { x: 76, y: 8, width: 20, height: 74 } },
    { id: `${facilityId}-excluded`, label: "Employee parking excluded", type: "excluded", count: 0, priorCount: 0, confidence: 100, dwellDays: 0, note: "Excluded from all counts.", included: false, position: { x: 31, y: 87, width: 65, height: 9 } },
  ];
}

export function OpsShell() {
  const [state, setState] = useState<OpsState>(() => cloneOpsState(demoOpsState));
  const [view, setView] = useState<OpsView>("overview");
  const [workspaceFacilityId, setWorkspaceFacilityId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    window.queueMicrotask(() => {
      if (cancelled) return;
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored) as OpsState;
          if (parsed.schemaVersion === 1) setState(parsed);
        }
      } catch {
        window.localStorage.removeItem(storageKey);
      } finally {
        setHydrated(true);
      }
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  }, [hydrated, state]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeFacility = useMemo(
    () => state.facilities.find((facility) => facility.id === workspaceFacilityId) ?? null,
    [state.facilities, workspaceFacilityId],
  );
  const openReviewCount = state.observations.filter((observation) => isObservationReviewable(observation.reviewStatus)).length;
  const reviewQueueKey = state.observations
    .filter((observation) => isObservationReviewable(observation.reviewStatus))
    .map((observation) => observation.id)
    .join("|");
  const draftSignalCount = state.signals.filter((signal) => signal.status === "draft").length;
  const activeFacilityCount = state.facilities.filter((facility) => facility.status !== "awaiting_capture").length;
  const approvedObservationCount = state.observations.filter((observation) => observation.reviewStatus === "approved").length;
  const navigation = (Object.keys(navLabels) as OpsView[]).map((id) => ({
    id,
    label: navLabels[id],
    count: id === "review" ? openReviewCount : id === "signals" ? draftSignalCount : id === "acquisitions" ? state.acquisitions.length : undefined,
  }));

  function withViewTransition(update: () => void) {
    const doc = document as Document & { startViewTransition?: (callback: () => void) => void };
    if (typeof doc.startViewTransition === "function") {
      doc.startViewTransition(update);
    } else {
      update();
    }
  }

  function navigate(nextView: OpsView) {
    withViewTransition(() => {
      setView(nextView);
      setWorkspaceFacilityId(null);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openFacility(facilityId: string) {
    withViewTransition(() => {
      setState((current) => ({ ...current, activeFacilityId: facilityId }));
      setView("facilities");
      setWorkspaceFacilityId(facilityId);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetDemo() {
    window.localStorage.removeItem(storageKey);
    setState(cloneOpsState(demoOpsState));
    setView("overview");
    setWorkspaceFacilityId(null);
    setNotice("Fictional operations data was reset to the original local demo state.");
  }

  function addFacility(name: string, location: string) {
    const id = `demo-${crypto.randomUUID().slice(0, 8)}`;
    const facility: Facility = {
      id,
      name: name.toLowerCase().includes("fictional") ? name : `${name} (Fictional)`,
      location,
      isDemo: true,
      sector: "heavy_equipment",
      status: "awaiting_capture",
      monitoringCadence: "weekly",
      lastObservedAt: null,
      imageConditions: "No fictional capture recorded",
      inventoryChange30DayPercent: 0,
      modeledWeeklyCompletions: { estimate: 0, low: 0, high: 0 },
      modeledWeeklyShipments: { estimate: 0, low: 0, high: 0 },
      zones: starterZones(id),
      trend: [],
    };
    setState((current) => ({ ...current, activeFacilityId: id, facilities: [...current.facilities, facility] }));
    setNotice(`${facility.name} was added to the local fictional registry.`);
    setWorkspaceFacilityId(id);
  }

  function updateZone(facilityId: string, zoneId: string, patch: Partial<Pick<Zone, "label" | "type" | "note" | "included">>) {
    setState((current) => ({
      ...current,
      facilities: current.facilities.map((facility) => facility.id === facilityId
        ? { ...facility, zones: facility.zones.map((zone) => zone.id === zoneId ? { ...zone, ...patch } : zone) }
        : facility),
    }));
  }

  function createAcquisition(input: NewAcquisitionInput) {
    const id = `acq-demo-${crypto.randomUUID().slice(0, 8)}`;
    const acquisition: Acquisition = {
      id,
      facilityId: input.facilityId,
      isDemo: true,
      providerLabel: input.providerLabel,
      source: input.source,
      status: "planned",
      rightsStatus: input.rightsStatus,
      rightsNote: input.rightsStatus === "derived_data_allowed"
        ? "Fictional derived-data permission selected for local prototype testing. No provider contract exists."
        : "Fictional acquisition rights require review before any customer-scoped output.",
      captureWindowStart: `${input.captureDate}T12:00:00Z`,
      captureWindowEnd: `${input.captureDate}T18:00:00Z`,
      requestedResolutionCm: input.requestedResolutionCm,
      maximumCloudCoverPercent: input.maximumCloudCoverPercent,
      estimatedCostUsd: input.estimatedCostUsd,
      recordedCostUsd: null,
      costBasis: "fictional_demo",
      receivedAt: null,
      qualityScore: null,
      note: "Local fictional planning record. No imagery order was placed.",
    };
    setState((current) => ({ ...current, acquisitions: [acquisition, ...current.acquisitions] }));
    setNotice("Planned acquisition saved locally. No provider order was placed.");
  }

  function approveObservation(observationId: string, counts: Record<string, number>, note: string) {
    const now = new Date().toISOString();
    setState((current) => {
      const observation = current.observations.find((item) => item.id === observationId);
      const facility = observation ? current.facilities.find((item) => item.id === observation.facilityId) : null;
      if (!observation || !facility) return current;

      const updatedZoneCounts = observation.zoneCounts.map((zoneCount) => ({
        ...zoneCount,
        count: counts[zoneCount.zoneId] ?? zoneCount.count,
        analystCorrected: (counts[zoneCount.zoneId] ?? zoneCount.count) !== zoneCount.count || zoneCount.analystCorrected,
      }));
      const includedIds = new Set(facility.zones.filter((zone) => zone.included).map((zone) => zone.id));
      const total = updatedZoneCounts.filter((zone) => includedIds.has(zone.zoneId)).reduce((sum, zone) => sum + zone.count, 0);
      const priorTotal = updatedZoneCounts.filter((zone) => includedIds.has(zone.zoneId)).reduce((sum, zone) => sum + zone.priorCount, 0);
      const changePercent = priorTotal ? Number((((total - priorTotal) / priorTotal) * 100).toFixed(1)) : null;
      const averageConfidence = Math.round(updatedZoneCounts.filter((zone) => includedIds.has(zone.zoneId)).reduce((sum, zone) => sum + zone.confidence, 0) / Math.max(1, includedIds.size));
      const updatedObservation: Observation = { ...observation, reviewStatus: "approved", totalIncludedCount: total, zoneCounts: updatedZoneCounts, reviewedBy: "Demo reviewer", reviewedAt: now, reviewNote: note || "Approved in the YardSignal Ops local prototype." };
      const signalType = total >= priorTotal ? "inventory_build" : "inventory_drawdown";
      const signalTitle = total >= priorTotal ? "Draft fictional inventory build" : "Draft fictional inventory drawdown";
      const generatedSignal: Signal = {
        id: `sig-demo-${crypto.randomUUID().slice(0, 8)}`,
        facilityId: facility.id,
        observationId,
        isDemo: true,
        type: signalType,
        status: "draft",
        severity: Math.abs(changePercent ?? 0) >= 5 ? "watch" : "info",
        title: signalTitle,
        summary: `Human-reviewed demo candidates changed from ${priorTotal} to ${total}. This interpretation still requires signal approval.`,
        priorValue: priorTotal,
        currentValue: total,
        unit: "units",
        changePercent,
        confidence: averageConfidence,
        generatedAt: now,
        approvedAt: null,
        approvedBy: null,
      };
      const signals = upsertDraftInventorySignal(current.signals, generatedSignal);
      return {
        ...current,
        observations: current.observations.map((item) => item.id === observationId ? updatedObservation : item),
        facilities: current.facilities.map((item) => item.id === facility.id ? {
          ...item,
          status: "monitoring",
          lastObservedAt: observation.observedAt,
          zones: item.zones.map((zone) => ({ ...zone, priorCount: zone.count, count: counts[zone.id] ?? zone.count })),
        } : item),
        signals,
      };
    });
    setNotice("Observation approved. A draft signal is ready for a separate decision.");
    setView("signals");
  }

  function returnObservation(observationId: string, note: string) {
    const now = new Date().toISOString();
    setState((current) => {
      const observation = current.observations.find((item) => item.id === observationId);
      return {
        ...current,
        observations: current.observations.map((item) => item.id === observationId ? {
          ...item,
          reviewStatus: "rejected",
          reviewNote: note || "Returned for correction in the local prototype.",
          reviewedBy: "Demo reviewer",
          reviewedAt: now,
        } : item),
        facilities: current.facilities.map((facility) => facility.id === observation?.facilityId ? { ...facility, status: "quality_review" } : facility),
      };
    });
    setNotice("Observation returned for correction. No signal or export was released.");
  }

  function approveSignal(signalId: string) {
    const now = new Date().toISOString();
    setState((current) => ({
      ...current,
      signals: current.signals.map((signal) => signal.id === signalId ? { ...signal, status: "approved", approvedAt: now, approvedBy: "Demo reviewer" } : signal),
    }));
    setNotice("Signal approved in the local point-in-time ledger. Export rights checks still apply.");
  }

  function recordExport(input: GeneratedExportInput) {
    const now = new Date().toISOString();
    setState((current) => ({
      ...current,
      exportJobs: [{
        id: `export-demo-${crypto.randomUUID().slice(0, 8)}`,
        customerId: input.customerId,
        isDemo: true,
        status: "completed",
        format: input.format,
        requestedAt: now,
        completedAt: now,
        requestedBy: "Demo operator",
        facilityIds: input.facilityIds,
        observationIds: input.observationIds,
        fields: input.fields,
        recordCount: input.observationIds.length,
        fileName: input.fileName,
        statusNote: "Generated locally inside the prototype. Nothing was sent or published.",
      }, ...current.exportJobs],
    }));
    setNotice("Customer-scoped demo file generated locally. Nothing was sent or published.");
  }

  return (
    <main className="ops-shell">
      <OpsHeader
        activeView={view}
        navigation={navigation}
        activeFacilities={activeFacilityCount}
        usableCoverage={`${approvedObservationCount} of ${state.facilities.length} approved`}
        onNavigate={(nextView) => navigate(nextView as OpsView)}
        onReset={resetDemo}
      />
      {notice && <div className="global-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notification">×</button></div>}

      {view === "overview" && <OverviewView state={state} onNavigate={navigate} onOpenFacility={openFacility} />}
      {view === "facilities" && activeFacility && <FacilityWorkspaceView key={activeFacility.id} facility={activeFacility} state={state} onBack={() => setWorkspaceFacilityId(null)} onNavigate={navigate} onUpdateZone={updateZone} />}
      {view === "facilities" && !activeFacility && <FacilityRegistryView state={state} onOpenFacility={openFacility} onAddFacility={addFacility} />}
      {view === "acquisitions" && <AcquisitionLedgerView state={state} onCreateAcquisition={createAcquisition} />}
      {view === "review" && <ReviewQueueView key={reviewQueueKey} state={state} onApprove={approveObservation} onReturn={returnObservation} />}
      {view === "signals" && <SignalLedgerView state={state} onApproveSignal={approveSignal} onNavigate={navigate} />}
      {view === "exports" && <ExportComposerView state={state} onRecordExport={recordExport} />}

      <footer className="site-footer">
        <span>YardSignal Ops prototype · Facility intelligence operating system</span>
        <span>All facilities, captures, customers, counts, costs, and decisions are fictional demo data.</span>
      </footer>
    </main>
  );
}
