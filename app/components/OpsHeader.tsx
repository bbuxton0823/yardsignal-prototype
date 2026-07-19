"use client";

import { useEffect, useState } from "react";

type NavigationItem = {
  id: string;
  label: string;
  count?: number;
};

type OpsHeaderProps = {
  activeView: string;
  navigation: NavigationItem[];
  activeFacilities: number;
  usableCoverage: string;
  onNavigate: (view: string) => void;
  onReset: () => void;
};

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <rect x="4.5" y="4.5" width="15" height="15" transform="rotate(45 12 12)" />
        <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function BriefingDate() {
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setToday(new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="portfolio-fact portfolio-fact--clock" aria-label="Briefing date">
      <span>Demo briefing</span>
      <strong>{today ?? "—"}</strong>
    </div>
  );
}

export function OpsHeader({
  activeView,
  navigation,
  activeFacilities,
  usableCoverage,
  onNavigate,
  onReset,
}: OpsHeaderProps) {
  return (
    <header className="ops-header">
      <div className="ops-brand-bar">
        <div className="brand-lockup" aria-label="YardSignal Ops">
          <BrandMark />
          <span>YardSignal <b>Ops</b></span>
        </div>
        <BriefingDate />
        <div className="portfolio-fact">
          <span>Monitoring program</span>
          <strong>{activeFacilities} active demo facilities</strong>
        </div>
        <div className="portfolio-fact portfolio-fact--coverage">
          <span>Usable-observation coverage</span>
          <strong>{usableCoverage}</strong>
        </div>
        <button className="reset-action" type="button" onClick={onReset}>Reset demo</button>
        <div className="prototype-flag">Operations prototype · Fictional demo data</div>
      </div>

      <nav className="work-nav" aria-label="YardSignal operations">
        {navigation.map((item) => (
          <button
            className={item.id === activeView ? "work-nav-item is-active" : "work-nav-item"}
            type="button"
            key={item.id}
            aria-current={item.id === activeView ? "page" : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && <small>{item.count}</small>}
          </button>
        ))}
      </nav>
    </header>
  );
}
