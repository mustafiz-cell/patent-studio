import { useState } from 'react';
import { STYLE_CONFIG } from '../utils/constants';

/* ── Collapsible Section ── */
function Section({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="adj-section">
      <button className="adj-section-header" onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <span className="adj-chevron">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="adj-section-body">{children}</div>}
    </div>
  );
}

/* ── Reusable Slider Row ── */
function Slider({ label, value, min, max, step = 1, unit = '', onChange }) {
  const display = step < 1 ? Number(value).toFixed(1) : value;
  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-1">
        <label className="text-[11px] text-zinc-400">{label}</label>
        <span className="text-[11px] text-zinc-500 tabular-nums font-mono">{display}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export default function AdjustmentsPanel({ settings, onChange, disabled }) {
  return (
    <div className={disabled ? 'opacity-50 pointer-events-none' : ''}>
      {/* ── Output Style ── */}
      <Section title="Output Style">
        <div className="flex flex-col gap-2">
          {Object.entries(STYLE_CONFIG).map(([key, config]) => (
            <button
              key={key}
              onClick={() => onChange('style', key)}
              className={`style-card ${settings.style === key ? 'active' : ''}`}
            >
              <div className="style-swatch" style={{ background: config.bg }} />
              <div>
                <div className="text-sm font-medium">{config.label}</div>
                <div className="text-[10px] text-zinc-500">{config.bg}</div>
              </div>
            </button>
          ))}
        </div>
      </Section>

      {/* ── Image Adjustments ── */}
      <Section title="Image Adjustments">
        <Slider label="Shadows"    value={settings.shadows}    min={-100} max={100}  onChange={v => onChange('shadows', v)} />
        <Slider label="Brightness" value={settings.brightness} min={-100} max={100}  onChange={v => onChange('brightness', v)} />
        <Slider label="Contrast"   value={settings.contrast}   min={-100} max={100}  onChange={v => onChange('contrast', v)} />
        <Slider label="Gamma"      value={settings.gamma}      min={0.1}  max={3.0}  step={0.05} onChange={v => onChange('gamma', v)} />
      </Section>

      {/* ── Edge Detection ── */}
      <Section title="Edge Detection">
        <Slider label="Pre-Filter Blur"  value={settings.blur}            min={0}   max={8}   unit="px" onChange={v => onChange('blur', v)} />
        <Slider label="Edge Sensitivity" value={settings.edgeSensitivity} min={1}   max={255} onChange={v => onChange('edgeSensitivity', v)} />
        <Slider label="Line Thickness"   value={settings.lineThickness}   min={0.5} max={5}   step={0.1} unit="px" onChange={v => onChange('lineThickness', v)} />
      </Section>
    </div>
  );
}
