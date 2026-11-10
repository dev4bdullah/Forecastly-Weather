import { SKY_THEMES } from '@/lib/theme';

// Every theme is its own layer so switching conditions cross-fades instead of snapping.
export default function SkyBackground({ theme }) {
  return (
    <div className="sky" aria-hidden="true">
      {SKY_THEMES.map((name) => (
        <div key={name} className={`sky__layer sky__layer--${name}`} data-active={name === theme} />
      ))}
    </div>
  );
}
