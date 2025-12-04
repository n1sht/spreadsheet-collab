const { v4: uuidv4 } = require('uuid');
const FormulaEngine = require('../utils/FormulaEngine');

class SpreadsheetManager {
  constructor() {
    this.spreadsheets = new Map();
    this.formulaEngine = new FormulaEngine();
  }

  // Create or get a spreadsheet
  getSpreadsheet(spreadsheetId) {
    if (!this.spreadsheets.has(spreadsheetId)) {
      this.spreadsheets.set(spreadsheetId, {
        id: spreadsheetId,
        cells: new Map(),
        history: [],
        historyIndex: -1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    return this.spreadsheets.get(spreadsheetId);
  }

  // Update a single cell
  updateCell(spreadsheetId, cellId, { value, formula, style }) {
    const spreadsheet = this.getSpreadsheet(spreadsheetId);
    
    // Get current cell or create new one
    const currentCell = spreadsheet.cells.get(cellId) || {
      id: cellId,
      value: '',
      formula: null,
      style: {},
      dependencies: []
    };

    // Save to history before update
    this.saveToHistory(spreadsheet);

    // Update cell
    const updatedCell = {
      ...currentCell,
      value: value !== undefined ? value : currentCell.value,
      formula: formula !== undefined ? formula : currentCell.formula,
      style: style !== undefined ? { ...currentCell.style, ...style } : currentCell.style
    };

    // If formula is provided, evaluate it
    if (formula !== undefined && formula !== null) {
      updatedCell.value = this.formulaEngine.evaluate(
        formula,
        spreadsheet.cells,
        cellId
      );
      updatedCell.dependencies = this.formulaEngine.getDependencies(formula);
    } else if (formula === null) {
      // Formula cleared, use raw value
      updatedCell.dependencies = [];
    }

    spreadsheet.cells.set(cellId, updatedCell);
    spreadsheet.updatedAt = new Date().toISOString();

    // Recalculate dependent cells
    this.recalculateDependents(spreadsheet, cellId);

    return updatedCell;
  }

  // Bulk update cells (for paste operations)
  bulkUpdateCells(spreadsheetId, updates) {
    const spreadsheet = this.getSpreadsheet(spreadsheetId);
    this.saveToHistory(spreadsheet);

    const updatedCells = [];
    const affectedCells = new Set();

    updates.forEach(({ cellId, value, formula, style }) => {
      const cell = this.updateCell(spreadsheetId, cellId, { value, formula, style });
      updatedCells.push({ cellId, ...cell });
      affectedCells.add(cellId);
    });

    // Recalculate all affected cells
    affectedCells.forEach(cellId => {
      this.recalculateDependents(spreadsheet, cellId);
    });

    return updatedCells;
  }

  // Recalculate cells that depend on the updated cell
  recalculateDependents(spreadsheet, updatedCellId) {
    const cellId = updatedCellId.includes(':') 
      ? updatedCellId.split(':')[0] 
      : updatedCellId;

    spreadsheet.cells.forEach((cell, cellIdKey) => {
      if (cell.dependencies && cell.dependencies.includes(cellId)) {
        if (cell.formula) {
          const newValue = this.formulaEngine.evaluate(
            cell.formula,
            spreadsheet.cells,
            cellIdKey
          );
          cell.value = newValue;
          spreadsheet.cells.set(cellIdKey, cell);
        }
      }
    });
  }

  // Save current state to history
  saveToHistory(spreadsheet) {
    // Don't save if nothing changed
    if (spreadsheet.historyIndex >= 0) {
      const currentState = this.serializeSpreadsheet(spreadsheet);
      const lastState = spreadsheet.history[spreadsheet.historyIndex];
      if (JSON.stringify(currentState) === JSON.stringify(lastState)) {
        return;
      }
    }

    // Remove any history after current index (for redo)
    if (spreadsheet.historyIndex < spreadsheet.history.length - 1) {
      spreadsheet.history = spreadsheet.history.slice(0, spreadsheet.historyIndex + 1);
    }

    // Save current state
    const state = this.serializeSpreadsheet(spreadsheet);
    spreadsheet.history.push(state);
    spreadsheet.historyIndex = spreadsheet.history.length - 1;

    // Limit history size (keep last 50 states)
    if (spreadsheet.history.length > 50) {
      spreadsheet.history.shift();
      spreadsheet.historyIndex--;
    }
  }

  // Apply history state (undo/redo)
  applyHistory(spreadsheetId, historyIndex) {
    const spreadsheet = this.getSpreadsheet(spreadsheetId);
    
    if (historyIndex < 0 || historyIndex >= spreadsheet.history.length) {
      return spreadsheet;
    }

    const state = spreadsheet.history[historyIndex];
    spreadsheet.cells = new Map(state.cells);
    spreadsheet.historyIndex = historyIndex;
    spreadsheet.updatedAt = new Date().toISOString();

    return spreadsheet;
  }

  // Serialize spreadsheet for history
  serializeSpreadsheet(spreadsheet) {
    return {
      cells: Array.from(spreadsheet.cells.entries()),
      timestamp: new Date().toISOString()
    };
  }

  // Get all cells as object
  getAllCells(spreadsheetId) {
    const spreadsheet = this.getSpreadsheet(spreadsheetId);
    const cellsObj = {};
    spreadsheet.cells.forEach((cell, cellId) => {
      cellsObj[cellId] = cell;
    });
    return cellsObj;
  }
}

module.exports = SpreadsheetManager;

