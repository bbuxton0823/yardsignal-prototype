"use client";

import type { CSSProperties } from "react";

import type { Facility } from "../lib/ops-types";

type YardCanvasProps = {
  facility: Facility;
  selectedZoneId: string | null;
  counts?: Record<string, number>;
  onSelectZone: (zoneId: string) => void;
  compact?: boolean;
};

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
  return (
    <section
      className={`yard-canvas-root${compact ? " yard-canvas-root--compact" : ""}`}
      aria-label={`${facility.name} operational zone canvas`}
    >
      <div className="yard-canvas-heading">
        <div>
          <p className="yard-canvas-kicker">Facility canvas · Stylized site plan</p>
          <h2 className="yard-canvas-title">{facility.name}</h2>
          <p className="yard-canvas-location">{facility.location}</p>
        </div>
        <div className="yard-canvas-legend" aria-label="Canvas legend">
          <span><i className="yard-canvas-legend-zone" aria-hidden="true" />Operational zone</span>
          <span><i className="yard-canvas-legend-unit" aria-hidden="true" />Estimated candidates</span>
        </div>
      </div>

      <div className="yard-canvas-surface">
        <div className="yard-canvas-capture-label">DEMO CAPTURE</div>
        <div className="yard-canvas-north" aria-hidden="true"><span>N</span></div>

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
                <span className="yard-canvas-markers" aria-hidden="true">
                  {Array.from({ length: markerCount }).map((_, markerIndex) => (
                    <i key={markerIndex}><span /></i>
                  ))}
                </span>
                {!zone.included && <span className="yard-canvas-exclusion">Excluded from analysis</span>}
              </button>
            );
          })}
        </div>
      </div>

      <p className="yard-canvas-caption">
        Select a zone to inspect its current demo count. The canvas is a fictional operational diagram, not satellite imagery.
      </p>

      <style>{`
        .yard-canvas-root {
          --yard-canvas-paper: #fcf8ef;
          --yard-canvas-sand: #ded0b6;
          --yard-canvas-charcoal: #20231f;
          --yard-canvas-surface: #44473f;
          --yard-canvas-rust: #974e32;
          --yard-canvas-moss: #c7ccb9;
          --yard-canvas-sky: #c4d3d1;
          --yard-canvas-quality: #e5bfaa;
          min-width: 0;
          color: var(--yard-canvas-charcoal);
          font-family: Arial, Helvetica, sans-serif;
        }

        .yard-canvas-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 12px;
        }

        .yard-canvas-kicker,
        .yard-canvas-location,
        .yard-canvas-title,
        .yard-canvas-caption {
          margin: 0;
        }

        .yard-canvas-kicker {
          color: #6b6d63;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.13em;
          text-transform: uppercase;
        }

        .yard-canvas-title {
          margin-top: 4px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(22px, 2.4vw, 31px);
          font-weight: 400;
          letter-spacing: -0.035em;
          line-height: 1.05;
        }

        .yard-canvas-location {
          margin-top: 4px;
          color: #6b6d63;
          font-size: 12px;
        }

        .yard-canvas-legend {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 12px;
          color: #6b6d63;
          font-size: 11px;
        }

        .yard-canvas-legend span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }

        .yard-canvas-legend-zone {
          width: 12px;
          height: 12px;
          border: 2px solid var(--yard-canvas-rust);
          border-radius: 50%;
        }

        .yard-canvas-legend-unit {
          width: 15px;
          height: 7px;
          border-radius: 2px;
          background: #44473f;
        }

        .yard-canvas-surface {
          position: relative;
          min-height: 560px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.28);
          background:
            linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px),
            var(--yard-canvas-surface);
          background-size: 36px 36px;
          box-shadow: 0 18px 48px rgba(51, 43, 29, 0.09);
          isolation: isolate;
        }

        .yard-canvas-root--compact .yard-canvas-surface {
          min-height: 360px;
        }

        .yard-canvas-capture-label {
          position: absolute;
          z-index: 8;
          top: 15px;
          left: 15px;
          padding: 6px 8px 5px;
          border: 1px solid rgba(252, 248, 239, 0.55);
          background: rgba(32, 35, 31, 0.78);
          color: var(--yard-canvas-paper);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.13em;
        }

        .yard-canvas-north {
          position: absolute;
          z-index: 8;
          top: 14px;
          right: 14px;
          display: grid;
          width: 34px;
          height: 34px;
          place-items: center;
          border: 1px solid rgba(252, 248, 239, 0.48);
          border-radius: 50%;
          background: rgba(32, 35, 31, 0.82);
          color: var(--yard-canvas-paper);
          font-size: 10px;
          font-weight: 700;
        }

        .yard-canvas-north::before {
          content: "";
          position: absolute;
          top: -8px;
          border-right: 4px solid transparent;
          border-bottom: 7px solid var(--yard-canvas-paper);
          border-left: 4px solid transparent;
        }

        .yard-canvas-building {
          position: absolute;
          z-index: 2;
          overflow: hidden;
          border: 1px solid rgba(252, 248, 239, 0.2);
          background: #20231f;
          color: var(--yard-canvas-paper);
          box-shadow: 0 10px 18px rgba(32, 35, 31, 0.16);
        }

        .yard-canvas-building strong,
        .yard-canvas-building small {
          display: block;
        }

        .yard-canvas-building strong {
          font-family: Georgia, "Times New Roman", serif;
          font-size: 16px;
          font-weight: 400;
        }

        .yard-canvas-building small {
          margin-top: 3px;
          color: #c7b690;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .yard-canvas-building--main {
          top: 8%;
          left: 20%;
          width: 54%;
          min-height: 94px;
          padding: 18px 20px 14px;
        }

        .yard-canvas-building--service {
          right: 5%;
          bottom: 8%;
          width: 15%;
          min-height: 66px;
          padding: 14px;
        }

        .yard-canvas-loading-bays {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 5px;
          margin-top: 14px;
        }

        .yard-canvas-loading-bays i {
          height: 9px;
          background: #777362;
        }

        .yard-canvas-road {
          position: absolute;
          z-index: 0;
          display: flex;
          justify-content: space-around;
          background: rgba(32, 35, 31, 0.42);
        }

        .yard-canvas-road span {
          background: rgba(252, 248, 239, 0.35);
        }

        .yard-canvas-road--horizontal {
          top: 33%;
          left: 0;
          width: 100%;
          height: 34px;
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
          border-right: 2px solid rgba(222, 208, 182, 0.43);
          border-left: 2px solid rgba(222, 208, 182, 0.43);
          background: repeating-linear-gradient(to bottom, transparent 0 9px, rgba(222, 208, 182, 0.28) 10px 12px);
        }

        .yard-canvas-zones {
          position: absolute;
          z-index: 4;
          inset: 0;
        }

        .yard-canvas-zone {
          position: absolute;
          min-width: 86px;
          min-height: 76px;
          padding: 15px;
          overflow: hidden;
          border: 2px solid rgba(32, 35, 31, 0.32);
          border-radius: 0;
          color: var(--yard-canvas-charcoal);
          cursor: pointer;
          text-align: left;
          transform-origin: center;
          transition: border-color 140ms ease, box-shadow 140ms ease, filter 140ms ease;
        }

        .yard-canvas-zone[data-zone-type="completion"] { background: rgba(222, 208, 182, 0.94); }
        .yard-canvas-zone[data-zone-type="quality"] { background: rgba(229, 191, 170, 0.94); }
        .yard-canvas-zone[data-zone-type="finished"] { background: rgba(199, 204, 185, 0.94); }
        .yard-canvas-zone[data-zone-type="outbound"] { background: rgba(196, 211, 209, 0.94); }
        .yard-canvas-zone[data-zone-type="excluded"] {
          background:
            repeating-linear-gradient(135deg, rgba(32, 35, 31, 0.1) 0 8px, rgba(252, 248, 239, 0.18) 8px 16px),
            rgba(165, 163, 146, 0.92);
        }

        .yard-canvas-zone:hover,
        .yard-canvas-zone--selected {
          z-index: 2;
          border-color: var(--yard-canvas-rust);
          box-shadow: inset 0 0 0 2px rgba(151, 78, 50, 0.25), 0 10px 22px rgba(32, 35, 31, 0.18);
          filter: saturate(1.08) brightness(1.03);
        }

        .yard-canvas-zone:focus-visible {
          z-index: 3;
          outline: 3px solid var(--yard-canvas-paper);
          outline-offset: 3px;
        }

        .yard-canvas-zone-heading {
          display: flex;
          align-items: start;
          justify-content: space-between;
          gap: 10px;
        }

        .yard-canvas-zone-heading > span > small,
        .yard-canvas-zone-heading > span > strong {
          display: block;
        }

        .yard-canvas-zone-heading small {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
        }

        .yard-canvas-zone-heading strong {
          margin-top: 3px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(13px, 1.5vw, 19px);
          font-weight: 400;
          letter-spacing: -0.02em;
          line-height: 1.02;
        }

        .yard-canvas-zone-heading b {
          display: flex;
          align-items: baseline;
          gap: 3px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(16px, 1.8vw, 23px);
          font-weight: 400;
          white-space: nowrap;
        }

        .yard-canvas-zone-heading b small {
          font-family: Arial, Helvetica, sans-serif;
          font-size: 10px;
        }

        .yard-canvas-markers {
          display: flex;
          flex-wrap: wrap;
          gap: 9px 7px;
          margin-top: 20px;
        }

        .yard-canvas-markers > i {
          position: relative;
          width: 21px;
          height: 9px;
          border-radius: 2px;
          background: rgba(45, 48, 43, 0.8);
        }

        .yard-canvas-markers > i::before,
        .yard-canvas-markers > i::after {
          content: "";
          position: absolute;
          bottom: -3px;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: var(--yard-canvas-charcoal);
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
          background: rgba(45, 48, 43, 0.7);
        }

        .yard-canvas-exclusion {
          position: absolute;
          right: 12px;
          bottom: 10px;
          padding: 4px 6px;
          background: rgba(32, 35, 31, 0.78);
          color: var(--yard-canvas-paper);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .yard-canvas-caption {
          padding-top: 9px;
          color: #6b6d63;
          font-size: 11px;
        }

        .yard-canvas-root--compact .yard-canvas-heading {
          align-items: start;
        }

        .yard-canvas-root--compact .yard-canvas-title {
          font-size: 22px;
        }

        .yard-canvas-root--compact .yard-canvas-building--main {
          min-height: 70px;
          padding: 12px 14px;
        }

        .yard-canvas-root--compact .yard-canvas-building strong,
        .yard-canvas-root--compact .yard-canvas-zone-heading strong {
          font-size: 12px;
        }

        .yard-canvas-root--compact .yard-canvas-zone {
          min-width: 64px;
          min-height: 58px;
          padding: 10px;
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
            min-width: 70px;
            min-height: 62px;
            padding: 10px;
          }

          .yard-canvas-zone-heading > span > small,
          .yard-canvas-zone-heading b small,
          .yard-canvas-markers {
            display: none;
          }

          .yard-canvas-zone-heading {
            display: grid;
            gap: 4px;
          }

          .yard-canvas-building--service,
          .yard-canvas-exclusion {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .yard-canvas-zone { transition: none; }
        }
      `}</style>
    </section>
  );
}
