import { compositeLayerMask } from '../../services/layerMask';
import React from 'react';
import {
  Rect,
  Circle,
  Star,
  Line,
  Arrow,
  RegularPolygon,
  Text as KonvaText,
  Image as KonvaImage,
  Group,
} from 'react-konva';
import useImage from 'use-image';
import Konva from 'konva';
import {
  CanvasElement,
  TextElement,
  ShapeElement,
  ImageElement,
  FrameElement,
  PathElement,
  DEFAULT_IMAGE_FILTERS,
  ImageFilters,
} from '../../types/editor';
import { KonvaFullImageFilter } from '../../services/imageProcessor';

interface ElementRendererProps {
  element: CanvasElement;
  isSelected: boolean;
  onSelect: (e: any) => void;
  onChange: (newAttrs: Partial<CanvasElement>) => void;
  onDragMove?: (e: any) => void;
  onDragEndSnap?: () => void;
  onContextMenu?: (e: any) => void;
}

function hasAnyCustomFilter(f?: Partial<ImageFilters>): boolean {
  if (!f) return false;
  return (
    (f.brightness ?? 0) !== 0 ||
    (f.contrast ?? 0) !== 0 ||
    (f.exposure ?? 0) !== 0 ||
    (f.saturation ?? 0) !== 0 ||
    (f.vibrance ?? 0) !== 0 ||
    (f.hue ?? 0) !== 0 ||
    (f.temperature ?? 0) !== 0 ||
    (f.tint ?? 0) !== 0 ||
    (f.sharpness ?? 0) > 0 ||
    (f.clarity ?? 0) !== 0 ||
    (f.highlights ?? 0) !== 0 ||
    (f.shadows ?? 0) !== 0 ||
    (f.whites ?? 0) !== 0 ||
    (f.blacks ?? 0) !== 0 ||
    (f.vignette ?? 0) > 0 ||
    (f.grain ?? 0) > 0 ||
    (f.filterPreset && f.filterPreset !== 'none') ||
    Boolean(f.levels && (f.levels.blackPoint > 0 || f.levels.whitePoint < 255 || Math.abs(f.levels.gamma - 1) > 0.01)) ||
    Boolean(f.curves && f.curves.some((pt) => Math.abs(pt.x - pt.y) > 1))
  );
}

function computeEffectShadowProps(el: CanvasElement) {
  const ds = el.effects?.dropShadow;
  const og = el.effects?.outerGlow;
  if (og?.enabled) {
    return {
      shadowColor: og.color || '#8B5CF6',
      shadowBlur: og.blur ?? 20,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowOpacity: og.intensity ?? 0.9,
    };
  }
  if (ds?.enabled) {
    return {
      shadowColor: ds.color || '#000000',
      shadowBlur: ds.blur ?? 12,
      shadowOffsetX: ds.offsetX ?? 4,
      shadowOffsetY: ds.offsetY ?? 6,
      shadowOpacity: ds.opacity ?? 0.65,
    };
  }
  const anyEl = el as any;
  if (anyEl.shadowColor || anyEl.shadowBlur) {
    return {
      shadowColor: anyEl.shadowColor,
      shadowBlur: anyEl.shadowBlur || 0,
      shadowOffsetX: anyEl.shadowOffsetX || 0,
      shadowOffsetY: anyEl.shadowOffsetY || 0,
    };
  }
  return {};
}

function getClipFunc(el: CanvasElement): React.ComponentProps<typeof Group>['clipFunc'] {
  if (!el.mask?.enabled) return undefined;
  return (ctx) => {
    const w = el.width;
    const h = el.height;
    if (el.mask?.inverted) {
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      if (el.mask.shape === 'ellipse') {
        ctx.ellipse(w / 2, h / 2, w * 0.35, h * 0.35, 0, 0, Math.PI * 2, true);
      } else {
        ctx.rect(w * 0.2, h * 0.2, w * 0.6, h * 0.6);
      }
      return ['evenodd'];
    } else {
      ctx.beginPath();
      if (el.mask?.shape === 'ellipse') {
        ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      } else {
        ctx.rect(0, 0, w, h);
      }
    }
  };
}

const ImageNode: React.FC<{
  element: ImageElement;
  onSelect: (e: any) => void;
  onChange: (newAttrs: Partial<CanvasElement>) => void;
  onDragMove?: (e: any) => void;
  onDragEndSnap?: () => void;
  onContextMenu?: (e: any) => void;
}> = ({ element, onSelect, onChange, onDragMove, onDragEndSnap, onContextMenu }) => {
  const [source] = useImage(element.src, 'anonymous');
  const maskActive = !!element.maskDataUrl && !element.maskDisabled;
  const [mask] = useImage(maskActive ? element.maskDataUrl! : '', 'anonymous');
  const image = React.useMemo(() => {
    if (!maskActive) return source;
    if (!source || !mask) return undefined;
    try { return compositeLayerMask(source, mask); } catch (error) { console.error('Máscara:', error); return undefined; }
  }, [source, mask, maskActive]);
  const imageRef = React.useRef<Konva.Image>(null);

  React.useEffect(() => {
    const node = imageRef.current;
    if (!node || !image) return;

    const f = { ...DEFAULT_IMAGE_FILTERS, ...(element.filters ?? {}) };
    const activeFilters: Array<(imageData: ImageData) => void> = [];

    if (hasAnyCustomFilter(f)) {
      activeFilters.push(KonvaFullImageFilter as any);
      (node as any).attrs = { ...(node as any).attrs, vyraFilters: f };
    }

    if (f.blur && f.blur > 0) {
      activeFilters.push(Konva.Filters.Blur);
      node.blurRadius(f.blur);
    }

    node.filters(activeFilters);
    if (activeFilters.length > 0) {
      node.cache();
    } else {
      node.clearCache();
    }
    node.getLayer()?.batchDraw();
  }, [image, element.filters, element.width, element.height]);

  const scaleX = element.flipX ? -1 : 1;
  const scaleY = element.flipY ? -1 : 1;
  const offsetX = element.flipX ? element.width : 0;
  const offsetY = element.flipY ? element.height : 0;
  const shadowProps = computeEffectShadowProps(element);
  const clipFunc = getClipFunc(element);
  const overlay = element.effects?.colorOverlay;

  const imgNode = (
    <KonvaImage
      ref={imageRef}
      id={clipFunc || overlay?.enabled ? undefined : element.id}
      image={image}
      x={clipFunc || overlay?.enabled ? offsetX : element.x + offsetX}
      y={clipFunc || overlay?.enabled ? offsetY : element.y + offsetY}
      width={element.width}
      height={element.height}
      rotation={clipFunc || overlay?.enabled ? 0 : element.rotation}
      opacity={clipFunc || overlay?.enabled ? 1 : element.opacity}
      visible={clipFunc || overlay?.enabled ? true : element.visible}
      draggable={clipFunc || overlay?.enabled ? false : !element.locked}
      scaleX={scaleX}
      scaleY={scaleY}
      globalCompositeOperation={element.blendMode}
      {...shadowProps}
      onClick={clipFunc || overlay?.enabled ? undefined : onSelect}
      onTap={clipFunc || overlay?.enabled ? undefined : onSelect}
      onContextMenu={clipFunc || overlay?.enabled ? undefined : onContextMenu}
      onDragMove={clipFunc || overlay?.enabled ? undefined : onDragMove}
      onDragEnd={(e) => {
        onDragEndSnap?.();
        if (clipFunc || overlay?.enabled) return;
        const rawX = Math.round(e.target.x());
        const rawY = Math.round(e.target.y());
        onChange({
          x: element.flipX ? rawX - element.width : rawX,
          y: element.flipY ? rawY - element.height : rawY,
        });
      }}
      onTransformEnd={(e) => {
        if (clipFunc || overlay?.enabled) return;
        const node = e.target;
        const sx = node.scaleX();
        const sy = node.scaleY();
        node.scaleX(element.flipX ? -1 : 1);
        node.scaleY(element.flipY ? -1 : 1);
        const newW = Math.max(20, Math.round(node.width() * Math.abs(sx)));
        const newH = Math.max(20, Math.round(node.height() * Math.abs(sy)));
        onChange({
          x: Math.round(node.x()) - (element.flipX ? newW : 0),
          y: Math.round(node.y()) - (element.flipY ? newH : 0),
          width: newW,
          height: newH,
          rotation: Math.round(node.rotation()),
        });
      }}
    />
  );

  if (clipFunc || overlay?.enabled) {
    return (
      <Group
        id={element.id}
        x={element.x}
        y={element.y}
        width={element.width}
        height={element.height}
        rotation={element.rotation}
        opacity={element.opacity}
        visible={element.visible}
        draggable={!element.locked}
        clipFunc={clipFunc}
        onClick={onSelect}
        onTap={onSelect}
        onContextMenu={onContextMenu}
        onDragMove={onDragMove}
        onDragEnd={(e) => {
          onDragEndSnap?.();
          onChange({ x: Math.round(e.target.x()), y: Math.round(e.target.y()) });
        }}
        onTransformEnd={(e) => {
          const node = e.target;
          const sx = node.scaleX();
          const sy = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: Math.round(node.x()),
            y: Math.round(node.y()),
            width: Math.max(20, Math.round(node.width() * sx)),
            height: Math.max(20, Math.round(node.height() * sy)),
            rotation: Math.round(node.rotation()),
          });
        }}
      >
        {imgNode}
        {overlay?.enabled && (
          <Rect
            width={element.width}
            height={element.height}
            fill={overlay.color || '#8B5CF6'}
            opacity={overlay.opacity ?? 0.35}
            listening={false}
          />
        )}
      </Group>
    );
  }

  return imgNode;
};

const FrameNode: React.FC<{
  element: FrameElement;
  onSelect: (e: any) => void;
  onChange: (newAttrs: Partial<CanvasElement>) => void;
  onDragMove?: (e: any) => void;
  onDragEndSnap?: () => void;
  onContextMenu?: (e: any) => void;
}> = ({ element, onSelect, onChange, onDragMove, onDragEndSnap, onContextMenu }) => {
  const [image] = useImage(element.imageSrc || '', 'anonymous');

  return (
    <Group
      id={element.id}
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      rotation={element.rotation}
      opacity={element.opacity}
      visible={element.visible}
      draggable={!element.locked}
      onClick={onSelect}
      onTap={onSelect}
      onContextMenu={onContextMenu}
      onDragMove={onDragMove}
      clipFunc={(ctx) => {
        if (element.frameShape === 'circle') {
          ctx.arc(element.width / 2, element.height / 2, element.width / 2, 0, Math.PI * 2, false);
        } else {
          ctx.rect(0, 0, element.width, element.height);
        }
      }}
      onDragEnd={(e) => {
        onDragEndSnap?.();
        onChange({
          x: Math.round(e.target.x()),
          y: Math.round(e.target.y()),
        });
      }}
    >
      <Rect
        width={element.width}
        height={element.height}
        fill="#262633"
        stroke={element.stroke || '#8B5CF6'}
        strokeWidth={element.strokeWidth || 4}
      />

      {image ? (
        <KonvaImage image={image} width={element.width} height={element.height} />
      ) : (
        <KonvaText
          text="PHOTO FRAME"
          x={0}
          y={element.height / 2 - 10}
          width={element.width}
          align="center"
          fill="#9CA3AF"
          fontSize={14}
          fontFamily="Inter"
        />
      )}
    </Group>
  );
};

function getGradientFillProps(shapeEl: ShapeElement) {
  const g = shapeEl.fillGradient;
  if (!g || !g.colorStops || g.colorStops.length < 2) {
    return { fill: shapeEl.fill };
  }
  const flatStops: Array<number | string> = [];
  g.colorStops.forEach((s) => {
    flatStops.push(s.offset, s.color);
  });
  if (g.type === 'radial') {
    return {
      fillRadialGradientStartPoint: { x: shapeEl.width / 2, y: shapeEl.height / 2 },
      fillRadialGradientEndPoint: { x: shapeEl.width / 2, y: shapeEl.height / 2 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: Math.max(shapeEl.width, shapeEl.height) * 0.65,
      fillRadialGradientColorStops: flatStops,
    };
  }
  return {
    fillLinearGradientStartPoint: g.startPoint || { x: 0, y: 0 },
    fillLinearGradientEndPoint: g.endPoint || { x: shapeEl.width, y: shapeEl.height },
    fillLinearGradientColorStops: flatStops,
  };
}

export const ElementRenderer: React.FC<ElementRendererProps> = ({
  element,
  onSelect,
  onChange,
  onDragMove,
  onDragEndSnap,
  onContextMenu,
}) => {
  if (!element.visible) return null;

  const shadowProps = computeEffectShadowProps(element);

  const commonProps = {
    id: element.id,
    x: element.x,
    y: element.y,
    rotation: element.rotation,
    opacity: element.opacity,
    draggable: !element.locked,
    globalCompositeOperation: element.blendMode,
    onClick: onSelect,
    onTap: onSelect,
    onContextMenu,
    onDragMove,
    onDragEnd: (e: any) => {
      onDragEndSnap?.();
      onChange({
        x: Math.round(e.target.x()),
        y: Math.round(e.target.y()),
      });
    },
    onTransformEnd: (e: any) => {
      const node = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);

      onChange({
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        width: Math.max(10, Math.round(node.width() * scaleX)),
        height: Math.max(10, Math.round(node.height() * scaleY)),
        rotation: Math.round(node.rotation()),
      });
    },
  };

  switch (element.type) {
    case 'text': {
      const textEl = element as TextElement;
      const displayText =
        textEl.textTransform === 'uppercase'
          ? textEl.text.toUpperCase()
          : textEl.textTransform === 'lowercase'
          ? textEl.text.toLowerCase()
          : textEl.text;

      return (
        <Group {...commonProps} clipFunc={getClipFunc(element)}>
          {textEl.backgroundColor && (
            <Rect
              x={-(textEl.backgroundPadding || 8)}
              y={-(textEl.backgroundPadding || 4)}
              width={textEl.width + (textEl.backgroundPadding || 8) * 2}
              height={textEl.height + (textEl.backgroundPadding || 4) * 2}
              fill={textEl.backgroundColor}
              cornerRadius={textEl.backgroundCornerRadius || 8}
            />
          )}

          <KonvaText
            text={displayText}
            fontSize={textEl.fontSize}
            fontFamily={textEl.fontFamily}
            fontStyle={`${textEl.fontStyle || 'normal'} ${textEl.fontWeight || 'normal'}`}
            fill={textEl.fill}
            stroke={textEl.stroke}
            strokeWidth={textEl.strokeWidth || 0}
            align={textEl.align}
            width={textEl.width}
            lineHeight={textEl.lineHeight}
            letterSpacing={textEl.letterSpacing}
            {...shadowProps}
          />
        </Group>
      );
    }

    case 'rect': {
      const shapeEl = element as ShapeElement;
      const fillProps = getGradientFillProps(shapeEl);

      if (shapeEl.shapeKind === 'triangle') {
        return (
          <Line
            {...commonProps}
            closed
            points={[shapeEl.width / 2, 0, shapeEl.width, shapeEl.height, 0, shapeEl.height]}
            {...fillProps}
            stroke={shapeEl.stroke}
            strokeWidth={shapeEl.strokeWidth}
            {...shadowProps}
          />
        );
      }
      if (shapeEl.shapeKind === 'arrow') {
        return (
          <Arrow
            {...commonProps}
            points={[0, shapeEl.height / 2, shapeEl.width, shapeEl.height / 2]}
            pointerLength={Math.min(30, shapeEl.width * 0.25)}
            pointerWidth={Math.min(24, shapeEl.height)}
            fill={shapeEl.fill}
            stroke={shapeEl.stroke || shapeEl.fill}
            strokeWidth={shapeEl.strokeWidth || 6}
            {...shadowProps}
          />
        );
      }
      if (shapeEl.shapeKind === 'hexagon') {
        return (
          <RegularPolygon
            {...commonProps}
            sides={6}
            radius={shapeEl.width / 2}
            {...fillProps}
            stroke={shapeEl.stroke}
            strokeWidth={shapeEl.strokeWidth}
            {...shadowProps}
          />
        );
      }

      return (
        <Rect
          {...commonProps}
          width={shapeEl.width}
          height={shapeEl.height}
          {...fillProps}
          stroke={shapeEl.stroke}
          strokeWidth={shapeEl.strokeWidth}
          cornerRadius={shapeEl.cornerRadius || 0}
          {...shadowProps}
        />
      );
    }

    case 'circle': {
      const shapeEl = element as ShapeElement;
      const radius = shapeEl.width / 2;
      const fillProps = getGradientFillProps(shapeEl);
      return (
        <Circle
          {...commonProps}
          radius={radius}
          {...fillProps}
          stroke={shapeEl.stroke}
          strokeWidth={shapeEl.strokeWidth}
          {...shadowProps}
        />
      );
    }

    case 'star': {
      const shapeEl = element as ShapeElement;
      const fillProps = getGradientFillProps(shapeEl);
      return (
        <Star
          {...commonProps}
          numPoints={shapeEl.numPoints || 5}
          innerRadius={shapeEl.innerRadius || shapeEl.width * 0.25}
          outerRadius={shapeEl.width / 2}
          {...fillProps}
          stroke={shapeEl.stroke}
          strokeWidth={shapeEl.strokeWidth}
          {...shadowProps}
        />
      );
    }

    case 'line': {
      const shapeEl = element as ShapeElement;
      return (
        <Line
          {...commonProps}
          points={[0, 0, shapeEl.width, 0]}
          stroke={shapeEl.stroke || shapeEl.fill}
          strokeWidth={shapeEl.strokeWidth || 4}
          lineCap="round"
        />
      );
    }

    case 'path': {
      const pathEl = element as PathElement;
      return (
        <Line
          {...commonProps}
          points={pathEl.points}
          closed={Boolean(pathEl.closed)}
          fill={pathEl.closed ? pathEl.fill : undefined}
          stroke={pathEl.stroke || '#8B5CF6'}
          strokeWidth={pathEl.strokeWidth || 3}
          tension={pathEl.tension ?? 0.2}
          lineCap="round"
          lineJoin="round"
          {...shadowProps}
        />
      );
    }

    case 'image': {
      return (
        <ImageNode
          element={element as ImageElement}
          onSelect={onSelect}
          onChange={onChange}
          onDragMove={onDragMove}
          onDragEndSnap={onDragEndSnap}
          onContextMenu={onContextMenu}
        />
      );
    }

    case 'frame': {
      return (
        <FrameNode
          element={element as FrameElement}
          onSelect={onSelect}
          onChange={onChange}
          onDragMove={onDragMove}
          onDragEndSnap={onDragEndSnap}
          onContextMenu={onContextMenu}
        />
      );
    }

    default:
      return null;
  }
};
