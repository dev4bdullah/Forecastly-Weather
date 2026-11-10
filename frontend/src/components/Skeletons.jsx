function Block({ width = '100%', height = 16, radius, className = '' }) {
  return <span className={`skeleton ${className}`} style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

export function WeatherSkeleton() {
  return (
    <div className="report" aria-busy="true">
      <p className="visually-hidden" role="status">
        Loading the forecast
      </p>

      <div className="hero">
        <Block width="min(320px, 70%)" height={18} />
        <Block width="min(260px, 55%)" height={14} />
        <div className="skeleton-stack">
          <Block width="min(640px, 95%)" height={40} />
          <Block width="min(460px, 75%)" height={40} />
        </div>
      </div>

      <div className="dashboard">
        <div className="dashboard__col">
          <div className="panel current">
            <Block width={90} height={14} />
            <div className="skeleton-inline">
              <Block width={150} height={96} radius={16} />
              <Block width={88} height={88} radius={44} />
            </div>
            <div className="skeleton-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <Block key={i} height={38} radius={10} />
              ))}
            </div>
          </div>
          <div className="panel aqi">
            <Block width={90} height={14} />
            <Block width={140} height={34} />
            <Block height={6} />
          </div>
        </div>

        <div className="dashboard__col">
          <div className="panel hourly">
            <Block width={120} height={14} />
            <Block height={200} radius={14} />
          </div>
          <div className="panel forecast">
            <Block width={120} height={14} />
            <div className="skeleton-row">
              {Array.from({ length: 6 }, (_, i) => (
                <Block key={i} width={104} height={168} radius={14} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CompareSkeleton() {
  return (
    <div className="compare__results" aria-busy="true">
      <p className="visually-hidden" role="status">
        Loading both cities
      </p>
      <Block width="min(560px, 90%)" height={30} />
      <div className="compare__grid">
        {[0, 1].map((key) => (
          <div key={key} className="panel city">
            <Block width="60%" height={20} />
            <Block width={120} height={72} radius={14} />
            <Block height={16} />
            <Block width="80%" height={16} />
            <div className="skeleton-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <Block key={i} height={38} radius={10} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
