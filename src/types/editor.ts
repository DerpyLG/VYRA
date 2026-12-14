export type ElementType = 'text' | 'rect' | 'circle' | 'star' | 'line' | 'image' | 'frame' | 'path';

export type BlendMode = GlobalCompositeOperation;

export const BLEND_MODES: Array<{ value: BlendMode; label: string }> = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiplicar' },
  { value: 'screen', label: 'Trama' },
  { value: 'overlay', label: 'Superponer' },
  { value: 'darken', label: 'Oscurecer' },
  { value: 'lighten', label: 'Aclarar' },
  { value: 'color-dodge', label: 'Sobreexponer color' },
  { value: 'color-burn', label: 'Subexponer color' },
  { value: 'hard-light', label: 'Luz fuerte' },
  { value: 'soft-light', label: 'Luz suave' },
  { value: 'difference', label: 'Diferencia' },
  { value: 'exclusion', label: 'Exclusión' },
];

export interface ElementEffects {
  dropShadow?: {
    enabled: boolean;
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
    opacity: number;
  };
  innerShadow?: {
    enabled: boolean;
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
  };
  outerGlow?: {
    enabled: boolean;
    color: string;
    blur: number;
    intensity: number;
  };
  innerGlow?: {
    enabled: boolean;
    color: string;
    blur: number;
  };
  colorOverlay?: {
    enabled: boolean;
    color: string;
    opacity: number;
  };
  textureOverlay?: {
    enabled: boolean;
    kind: 'none' | 'paper' | 'noise' | 'halftone' | 'scanlines';
    opacity: number;
  };
}

export interface LayerMask {
  enabled: boolean;
  inverted: boolean;
  shape: 'rect' | 'ellipse' | 'custom';
  dataUrl?: string;
}

export interface BaseElement {
  id: string;
  name: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  blendMode?: BlendMode;
  groupId?: string;
  groupName?: string;
  mask?: LayerMask;
  effects?: ElementEffects;
  flipX?: boolean;
  flipY?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  fontStyle?: 'normal' | 'italic';
  fill: string;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  stroke?: string;
  strokeWidth?: number;
  textTransform?: 'none' | 'uppercase' | 'lowercase';
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  backgroundColor?: string;
  backgroundCornerRadius?: number;
  backgroundPadding?: number;
}

export type ShapeKind = 'rect' | 'circle' | 'star' | 'line' | 'triangle' | 'arrow' | 'heart' | 'speech_bubble' | 'hexagon';

export interface ShapeGradient {
  type: 'linear' | 'radial';
  colorStops: Array<{ offset: number; color: string }>;
  startPoint?: { x: number; y: number };
  endPoint?: { x: number; y: number };
}

export interface ShapeElement extends BaseElement {
  type: 'rect' | 'circle' | 'star' | 'line';
  shapeKind?: ShapeKind;
  fill: string;
  fillGradient?: ShapeGradient;
  stroke: string;
  strokeWidth: number;
  cornerRadius?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  numPoints?: number;
  innerRadius?: number;
}

export interface PathElement extends BaseElement {
  type: 'path';
  points: number[];
  closed?: boolean;
  fill: string;
  stroke: string;
  strokeWidth: number;
  tension?: number;
}

export interface ImageFilters {
  brightness: number;
  contrast: number;
  exposure: number;
  saturation: number;
  vibrance?: number;
  hue: number;
  temperature: number;
  tint: number;
  blur: number;
  sharpness: number;
  clarity: number;
  noise: number;
  highlights: number;
  shadows: number;
  whites?: number;
  blacks?: number;
  vignette: number;
  grain: number;
  levels?: {
    blackPoint: number;
    gamma: number;
    whitePoint: number;
  };
  curves?: Array<{ x: number; y: number }>;
  hsl?: {
    hue: number;
    saturation: number;
    lightness: number;
  };
  filterPreset: string;
  filterIntensity: number;
}

export const DEFAULT_IMAGE_FILTERS: ImageFilters = {
  brightness: 0,
  contrast: 0,
  exposure: 0,
  saturation: 0,
  vibrance: 0,
  hue: 0,
  temperature: 0,
  tint: 0,
  blur: 0,
  sharpness: 0,
  clarity: 0,
  noise: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  vignette: 0,
  grain: 0,
  levels: { blackPoint: 0, gamma: 1, whitePoint: 255 },
  curves: [{ x: 0, y: 0 }, { x: 128, y: 128 }, { x: 255, y: 255 }],
  hsl: { hue: 0, saturation: 0, lightness: 0 },
  filterPreset: 'none',
  filterIntensity: 1,
};

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  originalSrc?: string;
  naturalWidth: number;
  naturalHeight: number;
  filters: ImageFilters;
  cropRect?: CropRect;
  maskDataUrl?: string;
  maskDisabled?: boolean;
}

export interface FrameElement extends BaseElement {
  type: 'frame';
  frameShape: 'circle' | 'rect' | 'heart';
  imageSrc?: string;
  stroke: string;
  strokeWidth: number;
}

export type CanvasElement = TextElement | ShapeElement | ImageElement | FrameElement | PathElement;

export interface Page {
  id: string;
  name: string;
  elements: CanvasElement[];
  backgroundColor?: string;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  transparentBackground?: boolean;
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
  isFavorite?: boolean;
  folder?: string;
}

export interface Project extends ProjectMetadata {
  elements: CanvasElement[];
  pages?: Page[];
  currentPageIndex?: number;
}

export interface DimensionPreset {
  id: string;
  name: string;
  category: 'social' | 'video' | 'stream' | 'print' | 'custom';
  width: number;
  height: number;
  aspectRatio: string;
  description: string;
  iconName: string;
}

export interface Template {
  id: string;
  name: string;
  category: string;
  width: number;
  height: number;
  backgroundColor: string;
  thumbnail: string;
  elements: CanvasElement[];
  tags: string[];
}

export interface BrandKit {
  colors: string[];
  fonts: {
    heading: string;
    subheading: string;
    body: string;
  };
  logos: string[];
}
