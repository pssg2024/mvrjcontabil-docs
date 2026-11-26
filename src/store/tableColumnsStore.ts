import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface TableColumnsState {
  widthsByTable: Record<string, Record<string, number>>;
  setColumnWidth: (tableId: string, columnId: string, width: number) => void;
  setTableWidths: (tableId: string, widths: Record<string, number>) => void;
  resetColumnWidth: (tableId: string, columnId: string) => void;
  resetTableWidths: (tableId: string) => void;
  resetAllTables: () => void;
}

export const useTableColumnsStore = create<TableColumnsState>()(
  persist(
    (set) => ({
      widthsByTable: {},
      setColumnWidth: (tableId, columnId, width) =>
        set((state) => {
          const clamped = Math.round(width);
          const prevTable = state.widthsByTable[tableId] || {};
          if (prevTable[columnId] === clamped) return state;
          return {
            widthsByTable: {
              ...state.widthsByTable,
              [tableId]: {
                ...prevTable,
                [columnId]: clamped,
              },
            },
          };
        }),
      setTableWidths: (tableId, widths) =>
        set((state) => ({
          widthsByTable: {
            ...state.widthsByTable,
            [tableId]: {
              ...(state.widthsByTable[tableId] || {}),
              ...widths,
            },
          },
        })),
      resetColumnWidth: (tableId, columnId) =>
        set((state) => {
          const prevTable = state.widthsByTable[tableId];
          if (!prevTable || !(columnId in prevTable)) return state;
          const nextTable = { ...prevTable };
          delete nextTable[columnId];
          const nextByTable = { ...state.widthsByTable };
          if (Object.keys(nextTable).length === 0) {
            delete nextByTable[tableId];
          } else {
            nextByTable[tableId] = nextTable;
          }
          return { widthsByTable: nextByTable };
        }),
      resetTableWidths: (tableId) =>
        set((state) => {
          if (!(tableId in state.widthsByTable)) return state;
          const nextByTable = { ...state.widthsByTable };
          delete nextByTable[tableId];
          return { widthsByTable: nextByTable };
        }),
      resetAllTables: () => set({ widthsByTable: {} }),
    }),
    {
      name: 'mvrj_admin_table_widths_v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
