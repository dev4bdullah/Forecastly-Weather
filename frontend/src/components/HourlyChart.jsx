'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { capitalize, formatHour, formatPercent, formatTemp, toDisplayTemp } from '@/lib/format';

const HEIGHT = 220;
const PAD = { top: 40, right: 28, bottom: 56, left: 28 };

// Catmull-Rom spline converted to cubic Bezier segments, for a smooth line through every point.
function smoothPath(points) {
  if (points.length === 0) return '';
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

export default function HourlyChart({ hourly, timezoneOffset, unit, step = 3 }) {
  const scrollRef = useRef(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(null);
  const gradientId = `hourly-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setViewportWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const chart = useMemo(() => {
    const count = hourly.length;
    const minSpacing = step === 1 ? 34 : 64;
    const width = Math.max(viewportWidth || 560, PAD.left + PAD.right + (count - 1) * minSpacing);
    const temps = hourly.map((h) => toDisplayTemp(h.temp, unit));
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    // A minimum span stops a flat day from turning tiny wobbles into dramatic peaks.
    const span = Math.max(max - min, 4);
    const low = min - span * 0.15;
    const high = max + span * 0.15;
    const innerWidth = width - PAD.left - PAD.right;
    const innerHeight = HEIGHT - PAD.top - PAD.bottom;
    const baseY = HEIGHT - PAD.bottom;

    const points = hourly.map((h, i) => ({
      x: PAD.left + (count === 1 ? innerWidth / 2 : (i * innerWidth) / (count - 1)),
      y: PAD.top + (1 - (temps[i] - low) / (high - low)) * innerHeight,
      data: h,
    }));
    const line = smoothPath(points);
    const area = points.length
      ? `${line} L ${points[points.length - 1].x},${baseY} L ${points[0].x},${baseY} Z`
      : '';

    return { width, points, line, area, baseY };
  }, [hourly, unit, viewportWidth, step]);

  if (!hourly?.length) return null;

  const labelEvery = step === 1 ? 3 : 1;
  const hourLabel = (index) => (index === 0 ? 'Now' : formatHour(hourly[index].dt, timezoneOffset));
  const active = activeIndex !== null ? chart.points[activeIndex] : null;

  function nearestIndex(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    let nearest = 0;
    chart.points.forEach((point, i) => {
      if (Math.abs(point.x - x) < Math.abs(chart.points[nearest].x - x)) nearest = i;
    });
    return nearest;
  }

  function keepInView(index) {
    const element = scrollRef.current;
    const point = chart.points[index];
    if (!element || !point) return;
    const margin = 48;
    if (point.x < element.scrollLeft + margin || point.x > element.scrollLeft + element.clientWidth - margin) {
      element.scrollTo({ left: point.x - element.clientWidth / 2, behavior: 'smooth' });
    }
  }

  function handleKeyDown(event) {
    const last = chart.points.length - 1;
    const current = activeIndex ?? 0;
    const moves = {
      ArrowRight: Math.min(last, current + 1),
      ArrowLeft: Math.max(0, current - 1),
      Home: 0,
      End: last,
    };
    if (event.key === 'Escape') {
      setActiveIndex(null);
      return;
    }
    if (event.key in moves) {
      event.preventDefault();
      setActiveIndex(moves[event.key]);
      keepInView(moves[event.key]);
    }
  }

  const readout = active
    ? `${hourLabel(activeIndex)}: ${formatTemp(active.data.temp, unit)}, ${capitalize(
        active.data.condition.description
      )}, ${formatPercent(active.data.pop)} chance of rain`
    : null;

  return (
    <section className="panel hourly" aria-labelledby="hourly-title">
      <div className="panel__head">
        <h2 id="hourly-title" className="panel__title">
          Next 24 hours
        </h2>
        <p className="panel__hint" aria-live="polite">
          {readout || (step === 3 ? 'Every 3 hours. Point at the line for details.' : 'Point at the line for details.')}
        </p>
      </div>

      <div className="chart__scroll" ref={scrollRef}>
        <svg
          className="chart"
          width={chart.width}
          height={HEIGHT}
          viewBox={`0 0 ${chart.width} ${HEIGHT}`}
          role="img"
          aria-label="Temperature over the next 24 hours. Use the left and right arrow keys to step through each time."
          tabIndex={0}
          onPointerMove={(event) => setActiveIndex(nearestIndex(event))}
          onPointerDown={(event) => setActiveIndex(nearestIndex(event))}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setActiveIndex(null);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setActiveIndex((index) => index ?? 0)}
          onBlur={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>

          <line x1={0} x2={chart.width} y1={chart.baseY} y2={chart.baseY} className="chart__axis" />
          <path d={chart.area} fill={`url(#${gradientId})`} />
          <path d={chart.line} className="chart__line" />

          {active && (
            <line x1={active.x} x2={active.x} y1={PAD.top - 24} y2={chart.baseY} className="chart__guide" />
          )}

          {chart.points.map((point, i) => {
            const isActive = i === activeIndex;
            const labelled = i % labelEvery === 0;
            return (
              <g key={point.data.dt}>
                {(labelled || isActive) && (
                  <text
                    x={point.x}
                    y={point.y - 14}
                    textAnchor="middle"
                    className={isActive ? 'chart__temp chart__temp--active' : 'chart__temp'}
                  >
                    {formatTemp(point.data.temp, unit)}
                  </text>
                )}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isActive ? 6 : 3.5}
                  className={isActive ? 'chart__dot chart__dot--active' : 'chart__dot'}
                />
                {labelled && (
                  <text x={point.x} y={chart.baseY + 22} textAnchor="middle" className="chart__hour">
                    {hourLabel(i)}
                  </text>
                )}
                {labelled && point.data.pop >= 0.2 && (
                  <text x={point.x} y={chart.baseY + 40} textAnchor="middle" className="chart__pop">
                    {formatPercent(point.data.pop)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <table className="visually-hidden">
        <caption>Hourly forecast</caption>
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Temperature</th>
            <th scope="col">Conditions</th>
            <th scope="col">Chance of rain</th>
          </tr>
        </thead>
        <tbody>
          {hourly.map((h, i) => (
            <tr key={h.dt}>
              <td>{hourLabel(i)}</td>
              <td>{formatTemp(h.temp, unit)}</td>
              <td>{h.condition.description}</td>
              <td>{formatPercent(h.pop)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
