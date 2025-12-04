import { useState, useEffect, useCallback } from 'react';

export function useSpreadsheet(spreadsheetId, socket) {
  const [cells, setCells] = useState({});
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [history, setHistory] = useState([]);

  // Join spreadsheet room when socket connects
  useEffect(() => {
    if (socket && spreadsheetId) {
      socket.emit('join-spreadsheet', spreadsheetId);

      socket.on('spreadsheet-state', (spreadsheet) => {
        const cellsObj = {};
        if (spreadsheet.cells) {
          // Handle both array format (from server) and object format
          if (Array.isArray(spreadsheet.cells)) {
            spreadsheet.cells.forEach(([cellId, cell]) => {
              cellsObj[cellId] = cell;
            });
          } else {
            Object.assign(cellsObj, spreadsheet.cells);
          }
        }
        setCells(cellsObj);
        setHistoryIndex(spreadsheet.historyIndex || -1);
      });

      socket.on('cell-updated', (data) => {
        setCells(prev => ({
          ...prev,
          [data.cellId]: {
            id: data.cellId,
            value: data.value,
            formula: data.formula,
            style: data.style || {}
          }
        }));
      });

      socket.on('bulk-updated', (data) => {
        const updates = {};
        data.updates.forEach(update => {
          updates[update.cellId] = {
            id: update.cellId,
            value: update.value,
            formula: update.formula,
            style: update.style || {}
          };
        });
        setCells(prev => ({ ...prev, ...updates }));
      });

      return () => {
        socket.off('spreadsheet-state');
        socket.off('cell-updated');
        socket.off('bulk-updated');
      };
    }
  }, [socket, spreadsheetId]);

  // Update cell
  const updateCell = useCallback((cellId, value, formula, style) => {
    if (!socket) return;

    // Optimistic update
    setCells(prev => ({
      ...prev,
      [cellId]: {
        id: cellId,
        value: value !== null ? value : prev[cellId]?.value,
        formula: formula !== null ? formula : prev[cellId]?.formula,
        style: style !== null ? { ...prev[cellId]?.style, ...style } : prev[cellId]?.style || {}
      }
    }));

    // Emit to server
    socket.emit('cell-update', {
      spreadsheetId,
      cellId,
      value,
      formula,
      style
    });
  }, [socket, spreadsheetId]);

  // Undo
  const undo = useCallback(() => {
    if (!socket || historyIndex <= 0) return;
    const newIndex = historyIndex - 1;
    socket.emit('apply-history', {
      spreadsheetId,
      historyIndex: newIndex
    });
  }, [socket, spreadsheetId, historyIndex]);

  // Redo
  const redo = useCallback(() => {
    if (!socket) return;
    // We need to get the history length from the server
    // For now, we'll just emit and let the server handle it
    socket.emit('apply-history', {
      spreadsheetId,
      historyIndex: historyIndex + 1
    });
  }, [socket, spreadsheetId, historyIndex]);

  const canUndo = historyIndex > 0;
  const canRedo = false; // We'd need to track max history index from server

  return {
    cells,
    updateCell,
    undo,
    redo,
    canUndo,
    canRedo
  };
}

