"use client";

import Image from "next/image";
import type { CSSProperties } from "react";

import type { Facility } from "../lib/ops-types";

type YardCanvasProps = {
  facility: Facility;
  selectedZoneId: string | null;
  counts?: Record<string, number>;
  onSelectZone: (zoneId: string) => void;
  compact?: boolean;
};

/** Demo facilities that ship with a simulated aerial capture. */
const CAPTURE_FACILITIES = new Set(["mesa", "waterloo", "fargo", "wichita", "tucson"]);

const zoneShapes: Record<Facility["zones"][number]["type"], string> = {
  completion: "polygon(0 3%, 94% 0, 100% 88%, 5% 100%)",
  quality: "polygon(3% 0, 100% 5%, 96% 100%, 0 93%)",
  finished: "polygon(0 0, 97% 2%, 100% 96%, 4% 100%)",
  outbound: "polygon(4% 0, 100% 4%, 96% 100%, 0 94%)",
  excluded: "polygon(0 5%, 95% 0, 100% 92%, 5% 100%)",
};

const zoneAbbreviations: Record<Facility["zones"][number]["type"], string> = {
  completion: "Completion",
  quality: "Quality",
  finished: "Finished",
  outbound: "Outbound",
  excluded: "Excluded",
};

function boundedPercent(value: number) {
  return `${Math.max(0, Math.min(100, value))}%`;
}

function zoneStyle(zone: Facility["zones"][number]): CSSProperties {
  return {
    left: boundedPercent(zone.position.x),
    top: boundedPercent(zone.position.y),
    width: boundedPercent(zone.position.width),
    height: boundedPercent(zone.position.height),
    clipPath: zoneShapes[zone.type],
    transform: `rotate(${zone.position.rotation ?? 0}deg)`,
  };
}

export function YardCanvas({
  facility,
  selectedZoneId,
  counts,
  onSelectZone,
  compact = false,
}: YardCanvasProps) {
  const hasCapture = CAPTURE_FACILITIES.has(facility.id);

  return (
    <section
      className={`yard-canvas-root${compact ? " yard-canvas-root--compact" : ""}${hasCapture ? " yard-canvas-root--capture" : ""}`}
      aria-label={`${facility.name} operational zone canvas`}
    >
      <div className="yard-canvas-heading">
        <div>
          <p className="yard-canvas-kicker">
            {hasCapture ? "Simulated capture · Zone overlay" : "Facility canvas · Stylized site plan"}
          </p>
          <h2 className="yard-canvas-title">{facility.name}</h2>
          <p className="yard-canvas-location">{facility.location}</p>
        </div>
        <div className="yard-canvas-legend" aria-label="Canvas legend">
          <span><i className="yard-canvas-legend-zone" aria-hidden="true" />Operational zone</span>
          <span><i className="yard-canvas-legend-unit" aria-hidden="true" />Estimated candidates</span>
        </div>
      </div>

      <div className="yard-canvas-surface">
        {hasCapture && (
          <Image
            className="yard-canvas-photo"
            src={`/captures/${facility.id}.jpg`}
            alt={`Simulated aerial capture of ${facility.name} demonstration site`}
            fill
            sizes="(max-width: 980px) 100vw, 65vw"
            unoptimized
          />
        )}
        <div className="yard-canvas-capture-label">
          {hasCapture ? "SIMULATED CAPTURE · FICTIONAL" : "DEMO DIAGRAM"}
        </div>
        <div className="yard-canvas-north" aria-hidden="true"><span>N</span></div>

        {!hasCapture && (
          <>
            <div className="yard-canvas-road yard-canvas-road--horizontal" aria-hidden="true">
              <span /><span /><span /><span /><span /><span />
            </div>
            <div className="yard-canvas-road yard-canvas-road--vertical" aria-hidden="true">
              <span /><span /><span /><span />
            </div>
            <div className="yard-canvas-rail" aria-hidden="true"><span /><span /><span /></div>

            <div className="yard-canvas-building yard-canvas-building--main" aria-hidden="true">
              <strong>Assembly and final inspection</strong>
              <small>Primary structure</small>
              <div className="yard-canvas-loading-bays">
                {Array.from({ length: 12 }).map((_, index) => <i key={index} />)}
              </div>
            </div>
            <div className="yard-canvas-building yard-canvas-building--service" aria-hidden="true">
              <strong>Service</strong>
              <small>Ancillary structure</small>
            </div>
          </>
        )}

        <div className="yard-canvas-zones" role="group" aria-label="Selectable operational zones">
          {facility.zones.map((zone, index) => {
            const count = counts?.[zone.id] ?? zone.count;
            const isSelected = zone.id === selectedZoneId;
            const markerCount = Math.min(compact ? 8 : 18, Math.max(2, Math.ceil(count / 12)));
            const inclusionLabel = zone.included ? "included in analysis" : "excluded from analysis";

            return (
              <button
                key={zone.id}
                className={`yard-canvas-zone${isSelected ? " yard-canvas-zone--selected" : ""}`}
                data-zone-type={zone.type}
                type="button"
                style={zoneStyle(zone)}
                aria-pressed={isSelected}
                aria-label={`${zone.label}, ${count} estimated candidates, ${zone.confidence}% confidence, ${inclusionLabel}`}
                onClick={() => onSelectZone(zone.id)}
              >
                <span className="yard-canvas-zone-heading">
                  <span>
                    <small>Zone {index + 1} · {zoneAbbreviations[zone.type]}</small>
                    <strong>{zone.label}</strong>
                  </span>
                  <b>{count}<small> est.</small></b>
                </span>
                {!hasCapture && (
                  <span className="yard-canvas-markers" aria-hidden="true">
                    {Array.from({ length: markerCount }).map((_, markerIndex) => (
                      <i key={markerIndex}><span /></i>
                    ))}
                  </span>
                )}
                {!zone.included && <span className="yard-canvas-exclusion">Excluded from analysis</span>}
              </button>
            );
          })}
        </div>
      </div>

      <p className="yard-canvas-caption">
        {hasCapture
          ? "Select a zone to inspect its current demo count. The capture is a simulated fictional scene rendered for this prototype — it is not real satellite imagery."
          : "Select a zone to inspect its current demo count. The canvas is a fictional operational diagram, not satellite imagery."}
      </p>

      <style>{`
        .yard-canvas-root {
          --yc-ink: oklch(0.26 0.02 75);
          --yc-mute: oklch(0.52 0.02 80);
          --yc-faint: oklch(0.64 0.018 82);
          --yc-paper: oklch(0.984 0.008 95);
          --yc-line: oklch(0.26 0.02 75 / 0.16);
          --yc-rust: oklch(0.5 0.125 43);
          --yc-completion: oklch(0.78 0.14 80);
          --yc-quality: oklch(0.72 0.13 320);
          --yc-finished: oklch(0.72 0.13 150);
          --yc-outbound: oklch(0.72 0.1 215);
          min-width: 0;
          color: var(--yc-ink);
          font-family: "Inter Variable", system-ui, sans-serif;
        }

        .yard-canvas-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 13px;
        }

        .yard-canvas-kicker,
        .yard-canvas-location,
        .yard-canvas-title,
        .yard-canvas-caption {
          margin: 0;
        }

        .yard-canvas-kicker {
          color: var(--yc-rust);
          font-family: "JetBrains Mono Variable", ui-monospace, monospace;
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .yard-canvas-title {
          margin-top: 5px;
          font-family: "Source Serif 4 Variable", Georgia, serif;
          font-size: clamp(21px, 2.2vw, 27px);
          font-weight: 620;
          letter-spacing: -0.02em;
          line-height: 1.05;
        }

        .yard-canvas-location {
          margin-top: 4px;
          color: var(--yc-mute);
          font-size: 12px;
        }

        .yard-canvas-legend {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 14px;
          color: var(--yc-mute);
          font-size: 10.5px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .yard-canvas-legend span {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
        }

        .yard-canvas-legend-zone {
          width: 11px;
          height: 11px;
          border: 1.5px solid var(--yc-rust);
          background: oklch(0.5 0.125 43 / 0.12);
        }

        .yard-canvas-legend-unit {
          width: 15px;
          height: 7px;
          border-radius: 2px;
          background: var(--yc-ink);
        }

        .yard-canvas-surface {
          position: relative;
          min-height: 560px;
          overflow: hidden;
          border: 1px solid var(--yc-line);
          border-radius: 10px;
          background: oklch(0.93 0.02 88);
          box-shadow: 0 1px 2px oklch(0.26 0.02 75 / 0.06), 0 16px 40px oklch(0.26 0.02 75 / 0.08);
          isolation: isolate;
        }

        .yard-canvas-root--compact .yard-canvas-surface {
          min-height: 380px;
        }

        /* --- Simulated capture mode --- */

        .yard-canvas-photo {
          position: absolute;
          inset: 0;
          z-index: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .yard-canvas-root--capture .yard-canvas-surface::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 1;
          background: linear-gradient(to bottom, oklch(0.26 0.02 75 / 0.16), transparent 26%, transparent 78%, oklch(0.26 0.02 75 / 0.2));
          pointer-events: none;
        }

        .yard-canvas-capture-label {
          position: absolute;
          z-index: 9;
          top: 16px;
          left: 16px;
          padding: 6px 10px;
          border-radius: 3px;
          background: oklch(0.26 0.02 75 / 0.82);
          color: oklch(0.96 0.013 92);
          font-family: "JetBrains Mono Variable", ui-monospace, monospace;
          font-size: 9.5px;
          font-weight: 600;
          letter-spacing: 0.14em;
        }

        .yard-canvas-north {
          position: absolute;
          z-index: 9;
          top: 14px;
          right: 16px;
          display: grid;
          width: 34px;
          height: 34px;
          place-items: center;
          border: 1px solid oklch(0.96 0.013 92 / 0.7);
          border-radius: 50%;
          background: oklch(0.26 0.02 75 / 0.6);
          color: oklch(0.96 0.013 92);
          font-family: "JetBrains Mono Variable", ui-monospace, monospace;
          font-size: 10px;
          font-weight: 700;
        }

        .yard-canvas-north::before {
          content: "";
          position: absolute;
          top: -8px;
          border-right: 4px solid transparent;
          border-bottom: 7px solid oklch(0.96 0.013 92);
          border-left: 4px solid transparent;
        }

        /* --- Zones on capture --- */

        .yard-canvas-zones {
          position: absolute;
          z-index: 4;
          inset: 0;
        }

        .yard-canvas-zone {
          position: absolute;
          min-width: 86px;
          min-height: 76px;
          padding: 10px;
          overflow: hidden;
          border: 1.5px solid;
          cursor: pointer;
          text-align: left;
          transform-origin: center;
          transition: filter 160ms ease, background 160ms ease;
        }

        .yard-canvas-root--capture .yard-canvas-zone[data-zone-type="completion"] {
          border-color: var(--yc-completion);
          background: oklch(0.78 0.14 80 / 0.16);
        }

        .yard-canvas-root--capture .yard-canvas-zone[data-zone-type="quality"] {
          border-color: var(--yc-quality);
          background: oklch(0.72 0.13 320 / 0.16);
        }

        .yard-canvas-root--capture .yard-canvas-zone[data-zone-type="finished"] {
          border-color: var(--yc-finished);
          background: oklch(0.72 0.13 150 / 0.16);
        }

        .yard-canvas-root--capture .yard-canvas-zone[data-zone-type="outbound"] {
          border-color: var(--yc-outbound);
          background: oklch(0.72 0.1 215 / 0.16);
        }

        .yard-canvas-root--capture .yard-canvas-zone[data-zone-type="excluded"] {
          border-color: oklch(0.96 0.013 92 / 0.75);
          background: repeating-linear-gradient(135deg, oklch(0.26 0.02 75 / 0.24) 0 7px, oklch(0.96 0.013 92 / 0.08) 7px 14px);
        }

        .yard-canvas-root--capture .yard-canvas-zone:hover {
          filter: brightness(1.12);
        }

        .yard-canvas-root--capture .yard-canvas-zone--selected {
          filter: brightness(1.16) saturate(1.15);
          border-width: 2.5px;
        }

        .yard-canvas-zone-heading {
          display: flex;
          align-items: start;
          justify-content: space-between;
          gap: 10px;
        }

        .yard-canvas-root--capture .yard-canvas-zone-heading {
          position: absolute;
          top: 8px;
          right: 8px;
          left: 8px;
          padding: 6px 8px;
          border-radius: 4px;
          background: oklch(0.26 0.02 75 / 0.78);
          color: oklch(0.96 0.013 92);
        }

        .yard-canvas-zone-heading > span > small,
        .yard-canvas-zone-heading > span > strong {
          display: block;
        }

        .yard-canvas-zone-heading small {
          font-family: "JetBrains Mono Variable", ui-monospace, monospace;
          font-size: 8.5px;
          font-weight: 600;
          letter-spacing: 0.12em;
          opacity: 0.85;
          text-transform: uppercase;
        }

        .yard-canvas-root--capture .yard-canvas-zone-heading strong {
          margin-top: 2px;
          font-family: "Inter Variable", system-ui, sans-serif;
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0;
          line-height: 1.15;
        }

        .yard-canvas-zone-heading b {
          display: flex;
          align-items: baseline;
          gap: 3px;
          font-family: "JetBrains Mono Variable", ui-monospace, monospace;
          font-size: 14px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .yard-canvas-zone-heading b small {
          font-size: 8px;
        }

        .yard-canvas-exclusion {
          position: absolute;
          right: 10px;
          bottom: 8px;
          padding: 3px 7px;
          border-radius: 3px;
          background: oklch(0.26 0.02 75 / 0.8);
          color: oklch(0.96 0.013 92);
          font-family: "JetBrains Mono Variable", ui-monospace, monospace;
          font-size: 8.5px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .yard-canvas-zone:focus-visible {
          z-index: 5;
          outline: 2.5px solid oklch(0.96 0.013 92);
          outline-offset: 2px;
        }

        /* --- Stylized fallback plan (no capture) --- */

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-surface {
          background:
            linear-gradient(oklch(0.26 0.02 75 / 0.045) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.26 0.02 75 / 0.045) 1px, transparent 1px),
            oklch(0.925 0.022 88);
          background-size: 34px 34px;
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-capture-label {
          border: 1px solid var(--yc-line);
          background: var(--yc-paper);
          color: var(--yc-mute);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-north {
          border-color: var(--yc-line);
          background: var(--yc-paper);
          color: var(--yc-ink);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-north::before {
          border-bottom-color: var(--yc-ink);
        }

        .yard-canvas-building {
          position: absolute;
          z-index: 2;
          overflow: hidden;
          border: 1px solid oklch(0.26 0.02 75 / 0.3);
          border-radius: 6px;
          background: oklch(0.3 0.02 76);
          color: oklch(0.96 0.013 92);
          box-shadow: 0 10px 22px oklch(0.26 0.02 75 / 0.18);
        }

        .yard-canvas-building strong,
        .yard-canvas-building small {
          display: block;
        }

        .yard-canvas-building strong {
          font-family: "Source Serif 4 Variable", Georgia, serif;
          font-size: 15px;
          font-weight: 600;
        }

        .yard-canvas-building small {
          margin-top: 3px;
          color: oklch(0.8 0.02 88);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .yard-canvas-building--main {
          top: 8%;
          left: 20%;
          width: 54%;
          min-height: 94px;
          padding: 16px 20px 14px;
        }

        .yard-canvas-building--service {
          right: 5%;
          bottom: 8%;
          width: 15%;
          min-height: 66px;
          padding: 13px 14px;
        }

        .yard-canvas-loading-bays {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 5px;
          margin-top: 14px;
        }

        .yard-canvas-loading-bays i {
          height: 8px;
          border-radius: 1.5px;
          background: oklch(0.8 0.02 88 / 0.5);
        }

        .yard-canvas-road {
          position: absolute;
          z-index: 0;
          display: flex;
          justify-content: space-around;
          background: oklch(0.26 0.02 75 / 0.12);
        }

        .yard-canvas-road span {
          background: oklch(0.96 0.013 92 / 0.65);
        }

        .yard-canvas-road--horizontal {
          top: 33%;
          left: 0;
          width: 100%;
          height: 32px;
          align-items: center;
        }

        .yard-canvas-road--horizontal span {
          width: 11%;
          height: 2px;
        }

        .yard-canvas-road--vertical {
          top: 0;
          left: 12%;
          width: 26px;
          height: 100%;
          flex-direction: column;
          align-items: center;
        }

        .yard-canvas-road--vertical span {
          width: 2px;
          height: 17%;
        }

        .yard-canvas-rail {
          position: absolute;
          z-index: 1;
          right: 1.5%;
          top: 20%;
          display: grid;
          gap: 5px;
          width: 8%;
          height: 63%;
          transform: rotate(2deg);
        }

        .yard-canvas-rail span {
          border-right: 2px solid oklch(0.26 0.02 75 / 0.25);
          border-left: 2px solid oklch(0.26 0.02 75 / 0.25);
          background: repeating-linear-gradient(to bottom, transparent 0 9px, oklch(0.26 0.02 75 / 0.2) 10px 12px);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone {
          border-color: oklch(0.26 0.02 75 / 0.35);
          color: var(--yc-ink);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone[data-zone-type="completion"] {
          background: oklch(0.86 0.08 85 / 0.92);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone[data-zone-type="quality"] {
          background: oklch(0.87 0.06 330 / 0.92);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone[data-zone-type="finished"] {
          background: oklch(0.87 0.06 150 / 0.92);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone[data-zone-type="outbound"] {
          background: oklch(0.86 0.05 220 / 0.92);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone[data-zone-type="excluded"] {
          background:
            repeating-linear-gradient(135deg, oklch(0.26 0.02 75 / 0.08) 0 8px, oklch(0.96 0.013 92 / 0.35) 8px 16px),
            oklch(0.88 0.015 88 / 0.94);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone:hover,
        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone--selected {
          z-index: 2;
          border-color: var(--yc-rust);
          border-width: 2.5px;
          filter: saturate(1.1) brightness(1.02);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone-heading {
          padding: 2px;
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone-heading small {
          color: var(--yc-mute);
          font-size: 9px;
          opacity: 1;
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone-heading strong {
          margin-top: 3px;
          font-family: "Source Serif 4 Variable", Georgia, serif;
          font-size: clamp(13px, 1.4vw, 17px);
          font-weight: 620;
          letter-spacing: -0.015em;
          line-height: 1.05;
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-zone-heading b {
          font-size: clamp(16px, 1.7vw, 21px);
          color: var(--yc-ink);
        }

        .yard-canvas-markers {
          display: flex;
          flex-wrap: wrap;
          gap: 9px 7px;
          margin-top: 18px;
        }

        .yard-canvas-markers > i {
          position: relative;
          width: 21px;
          height: 9px;
          border-radius: 2px;
          background: oklch(0.32 0.02 76 / 0.88);
        }

        .yard-canvas-markers > i::before,
        .yard-canvas-markers > i::after {
          content: "";
          position: absolute;
          bottom: -3px;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: var(--yc-ink);
        }

        .yard-canvas-markers > i::before { left: 2px; }
        .yard-canvas-markers > i::after { right: 2px; }

        .yard-canvas-markers > i span {
          position: absolute;
          top: -3px;
          right: 3px;
          width: 6px;
          height: 4px;
          border-radius: 2px 2px 0 0;
          background: oklch(0.32 0.02 76 / 0.7);
        }

        .yard-canvas-root:not(.yard-canvas-root--capture) .yard-canvas-exclusion {
          background: oklch(0.3 0.02 76 / 0.85);
        }

        .yard-canvas-caption {
          padding-top: 10px;
          color: var(--yc-faint);
          font-size: 11px;
        }

        /* --- Compact --- */

        .yard-canvas-root--compact .yard-canvas-heading {
          align-items: start;
        }

        .yard-canvas-root--compact .yard-canvas-title {
          font-size: 20px;
        }

        .yard-canvas-root--compact .yard-canvas-building--main {
          min-height: 70px;
          padding: 12px 14px;
        }

        .yard-canvas-root--compact .yard-canvas-building strong {
          font-size: 12px;
        }

        .yard-canvas-root--compact .yard-canvas-zone {
          min-width: 64px;
          min-height: 58px;
        }

        .yard-canvas-root--compact .yard-canvas-markers {
          gap: 7px 5px;
          margin-top: 12px;
        }

        .yard-canvas-root--compact .yard-canvas-markers > i {
          width: 16px;
          height: 7px;
        }

        @media (max-width: 720px) {
          .yard-canvas-heading {
            align-items: start;
            flex-direction: column;
            gap: 10px;
          }

          .yard-canvas-legend {
            justify-content: flex-start;
          }

          .yard-canvas-surface {
            min-height: 420px;
          }

          .yard-canvas-zone {
            min-width: 66px;
            min-height: 56px;
          }

          .yard-canvas-root--capture .yard-canvas-zone-heading {
            top: 4px;
            right: 4px;
            left: 4px;
            padding: 4px 6px;
          }

          .yard-canvas-zone-heading > span > small,
          .yard-canvas-zone-heading b small,
          .yard-canvas-markers {
            display: none;
          }

          .yard-canvas-building--service,
          .yard-canvas-exclusion {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .yard-canvas-zone {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
