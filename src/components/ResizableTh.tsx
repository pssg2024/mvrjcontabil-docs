import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTableColumnsStore } from '../store/tableColumnsStore';

export interface ColumnWidthSpec {
  id: string;
  defaultWidth: number;
  minWidth?: number;
  maxWidth?: number;
  minBreakpoint?: 'sm' | 'md' | 'lg';
}

const BREAKPOINT_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 640,
  md: 768,
  lg: 1024,
};

function useViewportWidth(): number {
  const [vw, setVw] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return vw;
}

export function useResizableColumns(tableId: string, specs: ColumnWidthSpec[]) {
  const savedWidths = useTableColumnsStore((s) => s.widthsByTable[tableId]);
  const setColumnWidth = useTableColumnsStore((s) => s.setColumnWidth);
  const resetColumnWidth = useTableColumnsStore((s) => s.resetColumnWidth);
  const resetTableWidths = useTableColumnsStore((s) => s.resetTableWidths);

  const viewportWidth = useViewportWidth();
  const [activeDragCol, setActiveDragCol] = useState<string | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const specMap = useMemo(() => {
    const map: Record<string, ColumnWidthSpec> = {};
    for (const spec of specs) {
      map[spec.id] = spec;
    }
    return map;
  }, [specs]);

  const getColWidth = useCallback(
    (colId: string): number => {
      const saved = savedWidths?.[colId];
      const spec = specMap[colId];
      const fallback = spec?.defaultWidth ?? 160;
      const min = spec?.minWidth ?? 80;
      const max = spec?.maxWidth ?? 720;
      if (typeof saved === 'number' && Number.isFinite(saved)) {
        return Math.min(max, Math.max(min, saved));
      }
      return fallback;
    },
    [savedWidths, specMap]
  );

  const startResize = useCallback(
    (e: React.PointerEvent<HTMLElement>, colId: string, thElement?: HTMLElement | null) => {
      e.preventDefault();
      e.stopPropagation();

      cleanupRef.current?.();

      const spec = specMap[colId];
      const min = spec?.minWidth ?? 80;
      const max = spec?.maxWidth ?? 720;
      const renderedWidth = thElement?.getBoundingClientRect().width;
      const initialWidth =
        typeof renderedWidth === 'number' && renderedWidth > 0
          ? Math.round(renderedWidth)
          : getColWidth(colId);

      const startX = e.clientX;
      setActiveDragCol(colId);

      const prevCursor = document.body.style.cursor;
      const prevUserSelect = document.body.style.userSelect;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startX;
        const nextWidth = Math.min(max, Math.max(min, Math.round(initialWidth + delta)));
        setColumnWidth(tableId, colId, nextWidth);
      };

      const finish = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        document.body.style.cursor = prevCursor;
        document.body.style.userSelect = prevUserSelect;
        setActiveDragCol(null);
        cleanupRef.current = null;
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      cleanupRef.current = finish;
    },
    [getColWidth, setColumnWidth, specMap, tableId]
  );

  const nudgeColumnWidth = useCallback(
    (colId: string, deltaPx: number) => {
      const spec = specMap[colId];
      const min = spec?.minWidth ?? 80;
      const max = spec?.maxWidth ?? 720;
      const current = getColWidth(colId);
      setColumnWidth(tableId, colId, Math.min(max, Math.max(min, current + deltaPx)));
    },
    [getColWidth, setColumnWidth, specMap, tableId]
  );

  const hasCustomWidths = Boolean(savedWidths && Object.keys(savedWidths).length > 0);
  const hasExplicitWidth = useCallback(
    (colId: string) => Boolean(savedWidths && typeof savedWidths[colId] === 'number'),
    [savedWidths]
  );

  const totalWidth = useMemo(
    () =>
      specs.reduce((acc, spec) => {
        if (spec.minBreakpoint && viewportWidth < BREAKPOINT_PX[spec.minBreakpoint]) {
          return acc;
        }
        return acc + getColWidth(spec.id);
      }, 0),
    [specs, getColWidth, viewportWidth]
  );

  return {
    getColWidth,
    startResize,
    nudgeColumnWidth,
    resetColumn: (colId: string) => resetColumnWidth(tableId, colId),
    resetAll: () => resetTableWidths(tableId),
    hasCustomWidths,
    hasExplicitWidth,
    activeDragCol,
    totalWidth,
    savedWidths: savedWidths || {},
  };
}

interface ResizableThProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  colId: string;
  widthPx: number;
  isResizing?: boolean;
  isLastColumn?: boolean;
  hasExplicitWidth?: boolean;
  onResizeStart: (e: React.PointerEvent<HTMLElement>, colId: string, thEl: HTMLElement | null) => void;
  onResetColumn?: (colId: string) => void;
  onNudgeColumn?: (colId: string, delta: number) => void;
  children: React.ReactNode;
}

export const ResizableTh: React.FC<ResizableThProps> = ({
  colId,
  widthPx,
  isResizing = false,
  isLastColumn = false,
  hasExplicitWidth = false,
  onResizeStart,
  onResetColumn,
  onNudgeColumn,
  className = '',
  style,
  children,
  ...rest
}) => {
  const thRef = useRef<HTMLTableCellElement>(null);

  const computedStyle: React.CSSProperties = {
    width: isLastColumn && !hasExplicitWidth ? undefined : `${widthPx}px`,
    minWidth: `${widthPx}px`,
    ...style,
  };

  const hasPositionClass = /\b(sticky|fixed|absolute|relative)\b/.test(className);

  return (
    <th
      ref={thRef}
      style={computedStyle}
      className={`${hasPositionClass ? '' : 'relative'} group/th select-none ${className}`}
      {...rest}
    >
      <div className="pr-2 overflow-hidden">{children}</div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={`Redimensionar coluna ${colId}`}
        tabIndex={0}
        title="Arraste para redimensionar · Duplo clique para restaurar largura"
        onPointerDown={(e) => onResizeStart(e, colId, thRef.current)}
        onDoubleClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onResetColumn?.(colId);
        }}
        onKeyDown={(e) => {
          if (!onNudgeColumn) return;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onNudgeColumn(colId, -16);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onNudgeColumn(colId, 16);
          }
        }}
        className={`absolute top-0 right-0 h-full w-2.5 cursor-col-resize touch-none flex items-center justify-center focus:outline-none ${
          isResizing ? 'z-20' : 'z-10'
        }`}
      >
        <span
          className={`w-[2px] h-4/6 rounded-full transition-colors ${
            isResizing
              ? 'bg-[#DFB76C]'
              : 'bg-slate-600/35 group-hover/th:bg-[#DFB76C]/80'
          }`}
        />
      </div>
    </th>
  );
};

interface ResetTableColumnsButtonProps {
  visible: boolean;
  onReset: () => void;
  className?: string;
}

export const ResetTableColumnsButton: React.FC<ResetTableColumnsButtonProps> = ({
  visible,
  onReset,
  className = '',
}) => {
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={onReset}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
      title="Restaurar larguras padrão das colunas"
    >
      <RotateCcw className="w-3 h-3 text-[#DFB76C]" />
      <span>Restaurar colunas</span>
    </button>
  );
};
