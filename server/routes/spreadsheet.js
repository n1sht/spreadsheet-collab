const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');
const SpreadsheetManager = require('../models/SpreadsheetManager');

const spreadsheetManager = new SpreadsheetManager();

// Get spreadsheet data
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const spreadsheet = spreadsheetManager.getSpreadsheet(id);
    const cells = spreadsheetManager.getAllCells(id);
    
    res.json({
      id: spreadsheet.id,
      cells,
      historyIndex: spreadsheet.historyIndex,
      historyLength: spreadsheet.history.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export to CSV
router.get('/:id/export/csv', (req, res) => {
  try {
    const { id } = req.params;
    const cells = spreadsheetManager.getAllCells(id);
    
    // Find the range of cells
    let minRow = Infinity, maxRow = 0;
    let minCol = Infinity, maxCol = 0;
    
    Object.keys(cells).forEach(cellId => {
      const match = cellId.match(/([A-Z]+)(\d+)/);
      if (match) {
        const col = match[1];
        const row = parseInt(match[2]);
        const colNum = colToNumber(col);
        
        minRow = Math.min(minRow, row);
        maxRow = Math.max(maxRow, row);
        minCol = Math.min(minCol, colNum);
        maxCol = Math.max(maxCol, colNum);
      }
    });

    // Build CSV
    let csv = '';
    for (let row = minRow; row <= maxRow; row++) {
      const rowData = [];
      for (let col = minCol; col <= maxCol; col++) {
        const colStr = numberToCol(col);
        const cellId = `${colStr}${row}`;
        const cell = cells[cellId];
        const value = cell ? (cell.value || '') : '';
        rowData.push(`"${String(value).replace(/"/g, '""')}"`);
      }
      csv += rowData.join(',') + '\n';
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=spreadsheet-${id}.csv`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export to Excel
router.get('/:id/export/excel', (req, res) => {
  try {
    const { id } = req.params;
    const cells = spreadsheetManager.getAllCells(id);
    
    // Convert cells to worksheet format
    const worksheet = {};
    Object.keys(cells).forEach(cellId => {
      const cell = cells[cellId];
      worksheet[cellId] = {
        v: cell.value || '',
        t: typeof cell.value === 'number' ? 'n' : 's'
      };
    });

    const workbook = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([]);
    
    // Find range and populate
    let minRow = Infinity, maxRow = 0;
    let minCol = Infinity, maxCol = 0;
    
    Object.keys(cells).forEach(cellId => {
      const match = cellId.match(/([A-Z]+)(\d+)/);
      if (match) {
        const col = match[1];
        const row = parseInt(match[2]);
        const colNum = colToNumber(col);
        
        minRow = Math.min(minRow, row);
        maxRow = Math.max(maxRow, row);
        minCol = Math.min(minCol, colNum);
        maxCol = Math.max(maxCol, colNum);
      }
    });

    // Populate worksheet
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const colStr = numberToCol(col);
        const cellId = `${colStr}${row}`;
        const cell = cells[cellId];
        if (cell && cell.value !== undefined && cell.value !== '') {
          const cellRef = XLSX.utils.encode_cell({ r: row - 1, c: col });
          ws[cellRef] = { v: cell.value, t: typeof cell.value === 'number' ? 'n' : 's' };
        }
      }
    }

    XLSX.utils.book_append_sheet(workbook, ws, 'Sheet1');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=spreadsheet-${id}.xlsx`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper functions
function colToNumber(col) {
  let num = 0;
  for (let i = 0; i < col.length; i++) {
    num = num * 26 + (col.charCodeAt(i) - 64);
  }
  return num - 1;
}

function numberToCol(num) {
  let col = '';
  num++;
  while (num > 0) {
    num--;
    col = String.fromCharCode(65 + (num % 26)) + col;
    num = Math.floor(num / 26);
  }
  return col;
}

module.exports = router;

