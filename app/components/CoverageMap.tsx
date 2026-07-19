"use client";

import type { Facility, FacilityStatus } from "../lib/ops-types";

type CoverageMapProps = {
  facilities: Facility[];
  onOpenFacility: (facilityId: string) => void;
};

/** Approximate coordinates for the fictional demo sites. */
const siteCoordinates: Record<string, { lon: number; lat: number }> = {
  mesa: { lon: -111.83, lat: 33.42 },
  waterloo: { lon: -92.34, lat: 42.49 },
  fargo: { lon: -96.79, lat: 46.88 },
  wichita: { lon: -97.34, lat: 37.69 },
  tucson: { lon: -110.97, lat: 32.22 },
};

/** Simplified contiguous-US boundary (lon, lat) for a stylized briefing map. */
const usBoundary: Array<[number, number]> = [
  [-124.7, 48.4], [-122.8, 49], [-117, 49], [-110, 49], [-104, 49], [-97.2, 49],
  [-95.2, 49.3], [-92.1, 48.6], [-89.6, 48], [-88.4, 48.3], [-86.7, 47.7], [-84.6, 46.5],
  [-83.9, 46], [-84.8, 45.5], [-83.5, 45.7], [-82.5, 45.5], [-82.9, 43.4], [-83.1, 42.2],
  [-82.4, 41.4], [-80.5, 42.2], [-79.8, 43.3], [-76.8, 43.6], [-76, 44.3], [-74.9, 45],
  [-71.5, 45], [-70.8, 45.3], [-70.3, 45.9], [-69.2, 47.4], [-67.8, 47], [-67, 45.7],
  [-67.1, 44.8], [-68.7, 44.3], [-70.2, 43.6], [-70.8, 42.9], [-70.6, 41.7], [-71.4, 41.7],
  [-71.9, 41.1], [-72.8, 41.2], [-73.7, 40.9], [-74, 40.5], [-73.9, 39.4], [-74.9, 38.9],
  [-75.9, 38], [-76.2, 37.2], [-75.8, 36.5], [-75.5, 35.6], [-76.3, 34.7], [-77.4, 34.2],
  [-78.5, 33.9], [-79.9, 32.8], [-80.9, 32.1], [-81.1, 30.4], [-81.6, 29], [-80.6, 28.5],
  [-80.1, 26.8], [-80.4, 25.6], [-81.7, 26.3], [-82.7, 27.9], [-83.9, 29.9], [-85.4, 29.8],
  [-86.4, 30.4], [-87.4, 30.4], [-88.9, 30.2], [-89.6, 29.4], [-90.6, 29.1], [-91.6, 29.4],
  [-93.8, 29.7], [-94.7, 29.4], [-95.9, 28.9], [-96.6, 28.4], [-97.2, 27.5], [-97.5, 26],
  [-99.1, 26.4], [-99.5, 27.5], [-100, 28.2], [-101.4, 29.8], [-102.9, 29.3], [-104.4, 29.3],
  [-105, 30.6], [-106.4, 31.8], [-108.2, 31.8], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5],
  [-118.4, 33.4], [-119.9, 34.1], [-120.6, 34.6], [-121.9, 36.6], [-122.4, 37.3], [-123, 38.3],
  [-124.1, 40.3], [-124.4, 42.8], [-124.1, 44.6], [-124, 46.3], [-124.7, 48.2],
];

const VIEW_W = 960;
const VIEW_H = 560;

function projectX(lon: number) {
  return ((lon + 125) / 59) * VIEW_W;
}

function projectY(lat: number) {
  return ((49.5 - lat) / 24.5) * VIEW_H;
}

const outlinePath = `${usBoundary
  .map(([lon, lat], index) => `${index === 0 ? "M" : "L"}${projectX(lon).toFixed(1)},${projectY(lat).toFixed(1)}`)
  .join(" ")} Z`;

const dotGrid: Array<{ x: number; y: number }> = [];
for (let x = 11; x < VIEW_W; x += 22) {
  for (let y = 11; y < VIEW_H; y += 22) {
    dotGrid.push({ x, y });
  }
}

const statusColors: Record<FacilityStatus, string> = {
  monitoring: "oklch(0.46 0.08 152)",
  quality_review: "oklch(0.56 0.11 72)",
  awaiting_capture: "oklch(0.47 0.06 235)",
};

const statusLabels: Record<FacilityStatus, string> = {
  monitoring: "Monitoring",
  quality_review: "Quality review",
  awaiting_capture: "Awaiting capture",
};

export function CoverageMap({ facilities, onOpenFacility }: CoverageMapProps) {
  const pins = facilities
    .map((facility) => {
      const coords = siteCoordinates[facility.id];
      if (!coords) return null;
      return {
        facility,
        x: projectX(coords.lon),
        y: projectY(coords.lat),
        city: facility.location.split(",")[0],
      };
    })
    .filter((pin): pin is NonNullable<typeof pin> => pin !== null);

  const presentStatuses = Array.from(new Set(pins.map((pin) => pin.facility.status)));

  return (
    <div>
      <svg
        className="coverage-map"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label="Stylized map of fictional demo facility coverage in the continental United States"
      >
        <defs>
          <clipPath id="coverage-us-clip">
            <path d={outlinePath} />
          </clipPath>
        </defs>
        <g clipPath="url(#coverage-us-clip)">
          {dotGrid.map((dot) => (
            <circle key={`${dot.x}-${dot.y}`} className="map-dots" cx={dot.x} cy={dot.y} r={1.5} />
          ))}
        </g>
        <path className="map-outline" d={outlinePath} />
        {pins.map((pin) => {
          const color = statusColors[pin.facility.status];
          const labelLeft = pin.x > VIEW_W / 2;
          return (
            <g
              key={pin.facility.id}
              className="map-pin"
              role="button"
              tabIndex={0}
              aria-label={`Open ${pin.facility.name} workspace`}
              onClick={() => onOpenFacility(pin.facility.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onOpenFacility(pin.facility.id);
                }
              }}
            >
              <circle className="halo" cx={pin.x} cy={pin.y} r={9} stroke={color} />
              <circle className="core" cx={pin.x} cy={pin.y} r={4} fill={color} />
              <text
                x={pin.x + (labelLeft ? 14 : -14)}
                y={pin.y + 4}
                textAnchor={labelLeft ? "start" : "end"}
              >
                {pin.city}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="map-legend">
        {presentStatuses.map((status) => (
          <span key={status}><i style={{ background: statusColors[status] }} />{statusLabels[status]}</span>
        ))}
        <span><i style={{ background: "oklch(0.26 0.02 75 / 0.25)", borderRadius: 0 }} />Fictional demo coverage</span>
      </div>
    </div>
  );
}
