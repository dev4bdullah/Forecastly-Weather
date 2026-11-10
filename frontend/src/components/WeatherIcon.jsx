export default function WeatherIcon({ condition, size = 64, className = '' }) {
  if (!condition?.icon) return null;
  const scale = size > 100 ? '4x' : '2x';

  return (
    // Provider icons are small PNGs served from their CDN, so a plain <img> is enough here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`weather-icon ${className}`}
      src={`https://openweathermap.org/img/wn/${condition.icon}@${scale}.png`}
      alt={condition.description}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
    />
  );
}
