import type {
  AcquisitionRightsStatus,
  ExportFormat,
  Facility,
  Observation,
  ObservationReviewStatus,
  OpsState,
  Signal,
} from "./ops-types";

export type LocalExportFormat = Extract<ExportFormat, "csv" | "json">;

export function cloneOpsState(state: OpsState): OpsState {
  return JSON.parse(JSON.stringify(state)) as OpsState;
}

export function formatDateTime(value: string | null): string {
  if (!value) return "Not available";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function formatShortDate(value: string | null): string {
  if (!value) return "Not scheduled";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function formatCurrency(value: number | null): string {
  if (value === null) return "Pending";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function humanize(value: string): string {
  return value.replaceAll("_", " ");
}

export function facilityInventory(facility: Facility): number {
  return facility.zones
    .filter((zone) => zone.included)
    .reduce((total, zone) => total + zone.count, 0);
}

export function finishedInventoryForObservation(facility: Facility, observation: Observation): number {
  const finishedZoneIds = new Set(
    facility.zones
      .filter((zone) => zone.included && zone.type === "finished")
      .map((zone) => zone.id),
  );
  return observation.zoneCounts
    .filter((zoneCount) => finishedZoneIds.has(zoneCount.zoneId))
    .reduce((total, zoneCount) => total + zoneCount.count, 0);
}

export function averageIncludedConfidence(facility: Facility, observation: Observation): number {
  const includedZoneIds = new Set(
    facility.zones.filter((zone) => zone.included).map((zone) => zone.id),
  );
  const includedCounts = observation.zoneCounts.filter((zoneCount) => includedZoneIds.has(zoneCount.zoneId));
  if (!includedCounts.length) return 0;
  return Math.round(
    includedCounts.reduce((total, zoneCount) => total + zoneCount.confidence, 0) / includedCounts.length,
  );
}

export function isObservationReviewable(status: ObservationReviewStatus): boolean {
  return status === "draft" || status === "needs_review";
}

export function isLocalExportFormat(format: ExportFormat): format is LocalExportFormat {
  return format === "csv" || format === "json";
}

export function localExportFormats(formats: readonly ExportFormat[]): LocalExportFormat[] {
  return formats.filter(isLocalExportFormat);
}

export function upsertDraftInventorySignal(signals: Signal[], generatedSignal: Signal): Signal[] {
  const existingInventorySignal = signals.find((signal) =>
    signal.observationId === generatedSignal.observationId
    && signal.status === "draft"
    && (signal.type === "inventory_build" || signal.type === "inventory_drawdown"),
  );
  if (!existingInventorySignal) return [generatedSignal, ...signals];
  return signals.map((signal) => signal.id === existingInventorySignal.id
    ? { ...generatedSignal, id: existingInventorySignal.id }
    : signal);
}

export function rightsPermitPrototypeExport(status: AcquisitionRightsStatus): boolean {
  return status === "demo_only" || status === "derived_data_allowed";
}

export function downloadFile(fileName: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function csvCell(value: string | number): string {
  const normalized = String(value).replaceAll('"', '""');
  return `"${normalized}"`;
}
