const LEVELS = [
  { label: 'Good', advice: 'Clean air. A good time to be outside.' },
  { label: 'Fair', advice: 'Acceptable for nearly everyone.' },
  { label: 'Moderate', advice: 'Sensitive groups should ease off long outdoor workouts.' },
  { label: 'Poor', advice: 'Limit long or intense time outdoors.' },
  { label: 'Very poor', advice: 'Stay indoors where you can and keep windows closed.' },
];

const POLLUTANTS = [
  ['pm2_5', 'PM2.5'],
  ['pm10', 'PM10'],
  ['o3', 'Ozone'],
  ['no2', 'NO₂'],
];

export default function AQISection({ aqi }) {
  if (!aqi?.index) return null;
  const level = LEVELS[aqi.index - 1] ?? LEVELS[0];

  return (
    <section className="panel aqi" aria-labelledby="aqi-title" data-level={aqi.index}>
      <h2 id="aqi-title" className="panel__title">
        Air quality
      </h2>

      <div className="aqi__headline">
        <p className="aqi__level">{level.label}</p>
        <p className="aqi__index">{aqi.index} on a 1 to 5 scale</p>
      </div>

      <div
        className="aqi__meter"
        role="meter"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={aqi.index}
        aria-valuetext={level.label}
        aria-label="Air quality index"
      >
        {LEVELS.map((item, index) => (
          <span key={item.label} className="aqi__segment" data-active={index + 1 === aqi.index} />
        ))}
      </div>

      <p className="aqi__advice">{level.advice}</p>

      <dl className="aqi__pollutants">
        {POLLUTANTS.map(([key, label]) =>
          aqi.components?.[key] !== undefined ? (
            <div key={key}>
              <dt>{label}</dt>
              <dd>
                {Math.round(aqi.components[key])} <span className="aqi__unit">µg/m³</span>
              </dd>
            </div>
          ) : null
        )}
      </dl>
    </section>
  );
}
