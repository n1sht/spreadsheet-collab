import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useSpreadsheet } from '../hooks/useSpreadsheet';
import FormulaBar from './FormulaBar';
import Grid from './Grid';
import './Spreadsheet.css';

function Spreadsheet({ spreadsheetId }) {
  const { socket, connected } = useSocket();
  const { cells, updateCell, undo, redo, canUndo, canRedo } = useSpreadsheet(
    spreadsheetId,
    socket
  );
  const [selectedCell, setSelectedCell] = useState('A1');
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [isFormula, setIsFormula] = useState(false);

  // Handle incoming updates from other users
  useEffect(() => {
    if (!socket) return;

    const handleCellUpdate = (data) => {
      // Cell was updated by another user
      // The useSpreadsheet hook will handle this
    };

    const handleBulkUpdate = (data) => {
      // Bulk update from another user
    };

    const handleCursorMove = (data) => {
      // Another user moved their cursor
    };

    socket.on('cell-updated', handleCellUpdate);
    socket.on('bulk-updated', handleBulkUpdate);
    socket.on('cursor-moved', handleCursorMove);

    return () => {
      socket.off('cell-updated', handleCellUpdate);
      socket.off('bulk-updated', handleBulkUpdate);
      socket.off('cursor-moved', handleCursorMove);
    };
  }, [socket]);

  const handleCellSelect = useCallback((cellId) => {
    setSelectedCell(cellId);
    const cell = cells[cellId];
    if (cell) {
      setEditValue(cell.formula || cell.value || '');
      setIsFormula(!!cell.formula);
    } else {
      setEditValue('');
      setIsFormula(false);
    }
    setEditingCell(null);

    // Broadcast cursor movement
    if (socket && connected) {
      socket.emit('cursor-move', { spreadsheetId, cellId });
    }
  }, [cells, socket, connected, spreadsheetId]);

  const handleCellDoubleClick = useCallback((cellId) => {
    setEditingCell(cellId);
    const cell = cells[cellId];
    if (cell) {
      setEditValue(cell.formula || cell.value || '');
      setIsFormula(!!cell.formula);
    } else {
      setEditValue('');
      setIsFormula(false);
    }
  }, [cells]);

  const handleCellEdit = useCallback((cellId, value) => {
    setEditValue(value);
  }, []);

  const handleCellCommit = useCallback(() => {
    if (editingCell === null) return;

    const cell = cells[editingCell];
    const trimmedValue = editValue.trim();

    if (trimmedValue === '') {
      // Clear cell
      updateCell(editingCell, '', null, null);
    } else if (trimmedValue.startsWith('=')) {
      // Formula
      updateCell(editingCell, null, trimmedValue, null);
    } else {
      // Regular value
      updateCell(editingCell, trimmedValue, null, null);
    }

    setEditingCell(null);
  }, [editingCell, editValue, cells, updateCell]);

  const handleKeyDown = useCallback((e) => {
    if (editingCell) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleCellCommit();
        // Move to cell below
        const [col, row] = parseCellId(selectedCell);
        handleCellSelect(getCellId(col, row + 1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setEditingCell(null);
        const cell = cells[selectedCell];
        setEditValue(cell ? (cell.formula || cell.value || '') : '');
      }
      return;
    }

    // Navigation
    const [col, row] = parseCellId(selectedCell);
    let newCol = col;
    let newRow = row;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        newRow = Math.max(1, row - 1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        newRow = row + 1;
        break;
      case 'ArrowLeft':
        e.preventDefault();
        newCol = Math.max(0, col - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        newCol = col + 1;
        break;
      case 'Enter':
        e.preventDefault();
        handleCellDoubleClick(selectedCell);
        return;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        updateCell(selectedCell, '', null, null);
        return;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          handleCellDoubleClick(selectedCell);
          return;
        }
    }

    if (newCol !== col || newRow !== row) {
      handleCellSelect(getCellId(newCol, newRow));
    }

    // Undo/Redo
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
    }
  }, [selectedCell, editingCell, cells, handleCellSelect, handleCellDoubleClick, updateCell, undo, redo]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="spreadsheet-container">
      <FormulaBar
        cellId={selectedCell}
        value={editValue}
        isFormula={isFormula}
        onChange={setEditValue}
        onCommit={handleCellCommit}
        editing={editingCell !== null}
      />
      <div className="spreadsheet-controls">
        <button
          className="control-button"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          ↶ Undo
        </button>
        <button
          className="control-button"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
        >
          ↷ Redo
        </button>
        <div className="connection-status">
          {connected ? '🟢 Connected' : '🔴 Disconnected'}
        </div>
      </div>
      <Grid
        cells={cells}
        selectedCell={selectedCell}
        editingCell={editingCell}
        onCellSelect={handleCellSelect}
        onCellDoubleClick={handleCellDoubleClick}
        onCellEdit={handleCellEdit}
        editValue={editValue}
      />
    </div>
  );
}

// Helper functions
function parseCellId(cellId) {
  const match = cellId.match(/([A-Z]+)(\d+)/);
  if (!match) return [0, 1];
  const colStr = match[1];
  const row = parseInt(match[2]);
  let col = 0;
  for (let i = 0; i < colStr.length; i++) {
    col = col * 26 + (colStr.charCodeAt(i) - 64);
  }
  return [col - 1, row];
}

function getCellId(col, row) {
  let colStr = '';
  let colNum = col + 1;
  while (colNum > 0) {
    colNum--;
    colStr = String.fromCharCode(65 + (colNum % 26)) + colStr;
    colNum = Math.floor(colNum / 26);
  }
  return colStr + row;
}

export default Spreadsheet;

