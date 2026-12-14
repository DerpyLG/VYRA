/**
 * ImageAdjustmentsPanel.tsx
 * Professional non-destructive image adjustments panel.
 * Attached to selected ImageElement via PropertiesPanel.
 */

import React, { useState, useCallback } from 'react';
import {
  Sun, Contrast, Droplets, Thermometer, Zap, Aperture,
  Wind, Layers, Sparkles, RotateCcw, Eye, Sliders, ChevronDown, ChevronUp,
} from 'lucide-react';
import { ImageElement, ImageFilters, DEFAULT_IMAGE_FILTERS } from '../../types/editor';
import { FILTER_PRESETS } from '../../services/imageProcessor';
import { useEditorStore } from '../../stores/editorStore';

interface SliderRowProps {
  label: string;
  icon?: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  unit?: string;
  formatValue?: (v: number) => string;
  onChange: (v: number) => void;
  onReset: () => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label, icon, value, min, max, step = 1, defaultValue, unit = '', formatValue, onChange, onReset,
}) => {
  const displayValue = formatValue ? formatValue(value) : `${value > 0 ? '+' : ''}${Math.round(value * 100) / 100}${unit}`;
  const isChanged = Math.abs(value - defaultValue) > 0.001;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-vyra-muted text-[11px] font-medium">
          {icon && <span className="opacity-60">{icon}</span>}
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-mono tabular-nums ${isChanged ? 'text-vyra-lavender' : 'text-vyra-dim'}`}>
            {displayValue}
          </span>
          {isChanged && (
            <button
              onClick={onReset}
              title="Reset to default"
              className="p-0.5 rounded text-vyra-dim hover:text-white hover:bg-vyra-elevated transition-colors"
            >
              <RotateCcw size={10} />
            </button>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-vyra-accent bg-vyra-elevated"
        style={{
          background: `linear-gradient(to right, #8B5CF6 0%, #8B5CF6 ${((value - min) / (max - min)) * 100}%, #2D2D3A ${((value - min) / (max - min)) * 100}%, #2D2D3A 100%)`
        }}
      />
    </div>
  );
};

interface SectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const Section: React.FC<SectionProps> = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-vyra-border pt-2">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-1 text-vyra-muted hover:text-white transition-colors"
      >
        <span className="text-[11px] font-semibold uppercase tracking-widest">{title}</span>
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>
      {open && <div className="flex flex-col gap-3 mt-2">{children}</div>}
    </div>
  );
};

interface ImageAdjustmentsPanelProps {
  element: ImageElement;
}

export const ImageAdjustmentsPanel: React.FC<ImageAdjustmentsPanelProps> = ({ element }) => {
  const { updateElement } = useEditorStore();

  const f = element.filters ?? DEFAULT_IMAGE_FILTERS;

  const update = useCallback((partial: Partial<ImageFilters>) => {
    updateElement(element.id, {
      filters: { ...f, ...partial },
    });
  }, [element.id, f, updateElement]);

  const reset = useCallback((key: keyof ImageFilters) => {
    update({ [key]: DEFAULT_IMAGE_FILTERS[key] });
  }, [update]);

  const resetAll = useCallback(() => {
    updateElement(element.id, { filters: { ...DEFAULT_IMAGE_FILTERS } });
  }, [element.id, updateElement]);

  const hasAnyChange = JSON.stringify(f) !== JSON.stringify(DEFAULT_IMAGE_FILTERS);

  // Filter preset grid
  const presetKeys = Object.keys(FILTER_PRESETS);

  return (
    <div className="flex flex-col gap-3 text-xs">
      {/* Header with reset all */}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
          <Sliders size={15} className="text-vyra-lavender" />
          Image Adjustments
        </span>
        {hasAnyChange && (
          <button
            onClick={resetAll}
            className="flex items-center gap-1 text-[10px] text-vyra-dim hover:text-red-400 transition-colors px-2 py-1 rounded-lg bg-vyra-elevated hover:bg-vyra-elevated/60 border border-vyra-border"
          >
            <RotateCcw size={10} />
            Reset All
          </button>
        )}
      </div>

      {/* Filter Presets */}
      <Section title="Presets" defaultOpen={true}>
        <div className="grid grid-cols-3 gap-1.5">
          {presetKeys.map((key) => {
            const preset = FILTER_PRESETS[key];
            const isActive = f.filterPreset === key;
            return (
              <button
                key={key}
                onClick={() => update({ filterPreset: key, filterIntensity: f.filterIntensity ?? 1 })}
                title={preset.description}
                className={`py-1.5 px-2 rounded-lg text-[10px] font-semibold transition-all border ${
                  isActive
                    ? 'bg-vyra-accent/20 border-vyra-accent text-vyra-lavender'
                    : 'bg-vyra-elevated border-vyra-border text-vyra-dim hover:text-white hover:border-vyra-accent/50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {f.filterPreset && f.filterPreset !== 'none' && (
          <SliderRow
            label="Preset Intensity"
            icon={<Eye size={11} />}
            value={f.filterIntensity ?? 1}
            min={0}
            max={1}
            step={0.01}
            defaultValue={1}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => update({ filterIntensity: v })}
            onReset={() => reset('filterIntensity')}
          />
        )}
      </Section>

      {/* Tonal */}
      <Section title="Tonal" defaultOpen={true}>
        <SliderRow
          label="Brightness"
          icon={<Sun size={11} />}
          value={f.brightness}
          min={-1}
          max={1}
          step={0.01}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`}
          onChange={(v) => update({ brightness: v })}
          onReset={() => reset('brightness')}
        />
        <SliderRow
          label="Contrast"
          icon={<Contrast size={11} />}
          value={f.contrast}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
          onChange={(v) => update({ contrast: v })}
          onReset={() => reset('contrast')}
        />
        <SliderRow
          label="Exposure"
          icon={<Aperture size={11} />}
          value={f.exposure}
          min={-2}
          max={2}
          step={0.01}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} EV`}
          onChange={(v) => update({ exposure: v })}
          onReset={() => reset('exposure')}
        />
        <SliderRow
          label="Highlights"
          icon={<Zap size={11} />}
          value={f.highlights}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
          onChange={(v) => update({ highlights: v })}
          onReset={() => reset('highlights')}
        />
        <SliderRow
          label="Shadows"
          icon={<Layers size={11} />}
          value={f.shadows}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
          onChange={(v) => update({ shadows: v })}
          onReset={() => reset('shadows')}
        />
      </Section>

      {/* Color */}
      <Section title="Color" defaultOpen={true}>
        <SliderRow
          label="Saturation"
          icon={<Droplets size={11} />}
          value={f.saturation}
          min={-1}
          max={1}
          step={0.01}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`}
          onChange={(v) => update({ saturation: v })}
          onReset={() => reset('saturation')}
        />
        <SliderRow
          label="Hue"
          icon={<Sparkles size={11} />}
          value={f.hue}
          min={-180}
          max={180}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}°`}
          onChange={(v) => update({ hue: v })}
          onReset={() => reset('hue')}
        />
        <SliderRow
          label="Temperature"
          icon={<Thermometer size={11} />}
          value={f.temperature}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
          onChange={(v) => update({ temperature: v })}
          onReset={() => reset('temperature')}
        />
        <SliderRow
          label="Tint"
          value={f.tint}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
          onChange={(v) => update({ tint: v })}
          onReset={() => reset('tint')}
        />
      </Section>

      {/* Detail */}
      <Section title="Detail" defaultOpen={false}>
        <SliderRow
          label="Sharpness"
          icon={<Wind size={11} />}
          value={f.sharpness}
          min={0}
          max={10}
          step={0.1}
          defaultValue={0}
          formatValue={(v) => `${v.toFixed(1)}`}
          onChange={(v) => update({ sharpness: v })}
          onReset={() => reset('sharpness')}
        />
        <SliderRow
          label="Clarity"
          value={f.clarity}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v}`}
          onChange={(v) => update({ clarity: v })}
          onReset={() => reset('clarity')}
        />
        <SliderRow
          label="Blur"
          value={f.blur}
          min={0}
          max={40}
          step={0.5}
          defaultValue={0}
          formatValue={(v) => `${v.toFixed(1)} px`}
          onChange={(v) => update({ blur: v })}
          onReset={() => reset('blur')}
        />
        <SliderRow
          label="Noise Reduction"
          value={f.noise}
          min={0}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => update({ noise: v })}
          onReset={() => reset('noise')}
        />
      </Section>

      {/* Creative */}
      <Section title="Creative" defaultOpen={false}>
        <SliderRow
          label="Vignette"
          value={f.vignette}
          min={0}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => update({ vignette: v })}
          onReset={() => reset('vignette')}
        />
        <SliderRow
          label="Grain"
          value={f.grain}
          min={0}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => update({ grain: v })}
          onReset={() => reset('grain')}
        />
      </Section>
    </div>
  );
};

