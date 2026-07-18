export type ZoneType =
  | "completion"
  | "quality"
  | "finished"
  | "outbound"
  | "excluded";

export type OpsView =
  | "overview"
  | "facilities"
  | "acquisitions"
  | "review"
  | "signals"
  | "exports";

export type Zone = {
  id: string;
  label: string;
  type: ZoneType;
  count: number;
  priorCount: number;
  confidence: number;
  dwellDays: number;
  note: string;
  included: boolean;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
  };
};

export type InventoryTrendPoint = {
  observedAt: string;
  label: string;
  count: number;
  confidence: number;
  usable: boolean;
};

export type ModeledRange = {
  estimate: number;
  low: number;
  high: number;
};

export type FacilityStatus =
  | "monitoring"
  | "awaiting_capture"
  | "quality_review";

export type Facility = {
  id: string;
  name: string;
  location: string;
  isDemo: true;
  sector: "heavy_equipment";
  status: FacilityStatus;
  monitoringCadence: "weekly" | "biweekly";
  lastObservedAt: string | null;
  imageConditions: string;
  inventoryChange30DayPercent: number;
  modeledWeeklyCompletions: ModeledRange;
  modeledWeeklyShipments: ModeledRange;
  zones: Zone[];
  trend: InventoryTrendPoint[];
};

export type AcquisitionStatus =
  | "planned"
  | "requested"
  | "scheduled"
  | "received"
  | "accepted"
  | "rejected";

export type AcquisitionRightsStatus =
  | "demo_only"
  | "pending_review"
  | "derived_data_allowed"
  | "restricted";

export type AcquisitionSource =
  | "demo_archive"
  | "demo_tasking"
  | "demo_upload";

export type Acquisition = {
  id: string;
  facilityId: string;
  isDemo: true;
  providerLabel: string;
  source: AcquisitionSource;
  status: AcquisitionStatus;
  rightsStatus: AcquisitionRightsStatus;
  rightsNote: string;
  captureWindowStart: string;
  captureWindowEnd: string;
  requestedResolutionCm: number;
  maximumCloudCoverPercent: number;
  estimatedCostUsd: number;
  recordedCostUsd: number | null;
  costBasis: "fictional_demo";
  receivedAt: string | null;
  qualityScore: number | null;
  note: string;
};

export type ObservationReviewStatus =
  | "draft"
  | "needs_review"
  | "approved"
  | "rejected";

export type ObservationZoneCount = {
  zoneId: string;
  count: number;
  priorCount: number;
  confidence: number;
  analystCorrected: boolean;
  note: string;
};

export type Observation = {
  id: string;
  facilityId: string;
  acquisitionId: string;
  isDemo: true;
  observedAt: string;
  priorObservedAt: string;
  reviewStatus: ObservationReviewStatus;
  imageQualityScore: number;
  totalIncludedCount: number;
  modelVersion: string;
  createdBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string;
  zoneCounts: ObservationZoneCount[];
};

export type SignalType =
  | "inventory_build"
  | "inventory_drawdown"
  | "outbound_dwell"
  | "observation_quality";

export type SignalStatus = "draft" | "approved";

export type SignalSeverity = "info" | "watch" | "priority";

export type Signal = {
  id: string;
  facilityId: string;
  observationId: string;
  isDemo: true;
  type: SignalType;
  status: SignalStatus;
  severity: SignalSeverity;
  title: string;
  summary: string;
  priorValue: number;
  currentValue: number;
  unit: "units" | "days" | "percent";
  changePercent: number | null;
  confidence: number;
  generatedAt: string;
  approvedAt: string | null;
  approvedBy: string | null;
};

export type EntitledField =
  | "facility_metadata"
  | "finished_inventory"
  | "inventory_change"
  | "zone_counts"
  | "confidence"
  | "signal_events"
  | "modeled_completions"
  | "modeled_shipments"
  | "observation_quality";

export type CustomerStatus = "design_partner" | "pilot" | "inactive";

export type Customer = {
  id: string;
  name: string;
  isDemo: true;
  segment: string;
  status: CustomerStatus;
  facilityEntitlements: string[];
  fieldEntitlements: EntitledField[];
  deliveryCadence: "weekly" | "monthly";
  deliveryFormats: Array<"csv" | "json" | "pdf">;
  imageryAccess: false;
  useRestriction: string;
};

export type ExportFormat = "csv" | "json" | "pdf";

export type ExportStatus = "queued" | "processing" | "completed" | "failed";

export type ExportJob = {
  id: string;
  customerId: string;
  isDemo: true;
  status: ExportStatus;
  format: ExportFormat;
  requestedAt: string;
  completedAt: string | null;
  requestedBy: string;
  facilityIds: string[];
  observationIds: string[];
  fields: EntitledField[];
  recordCount: number;
  fileName: string | null;
  statusNote: string;
};

export type OpsState = {
  schemaVersion: 1;
  seedNote: string;
  generatedAt: string;
  activeFacilityId: string;
  facilities: Facility[];
  acquisitions: Acquisition[];
  observations: Observation[];
  signals: Signal[];
  customers: Customer[];
  exportJobs: ExportJob[];
};
