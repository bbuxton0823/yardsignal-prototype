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
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>YardSignal <b>Ops</b></span>
        </div>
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
