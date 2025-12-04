import React, { useRef, useEffect } from 'react';
import './Grid.css';

const ROWS = 100;
const COLS = 26;
const CELL_WIDTH = 100;
const CELL_HEIGHT = 25;
const HEADER_WIDTH = 50;
const HEADER_HEIGHT = 25;

function Grid({ cells, selectedCell, editingCell, onCellSelect, onCellDoubleClick, onCellEdit, editValue }) {
  const gridRef = useRef(null);
  const [scrollPosition, setScrollPosition] = React.useState({ x: 0, y: 0 });

  // Convert column number to letter (0 -> A, 1 -> B, etc.)
  const getColumnLabel = (col) => {
    let label = '';
    let colNum = col + 1;
    while (colNum > 0) {
      colNum--;
      label = String.fromCharCode(65 + (colNum % 26)) + label;
      colNum = Math.floor(colNum / 26);
    }
    return label;
  };

  // Get cell ID from column and row
  const getCellId = (col, row) => {
    return `${getColumnLabel(col)}${row}`;
  };

  // Get cell style
  const getCellStyle = (cellId) => {
    const cell = cells[cellId];
    if (!cell || !cell.style) return {};
    
    const style = {};
    if (cell.style.backgroundColor) {
      style.backgroundColor = cell.style.backgroundColor;
    }
    if (cell.style.color) {
      style.color = cell.style.color;
    }
    if (cell.style.fontWeight) {
      style.fontWeight = cell.style.fontWeight;
    }
    if (cell.style.fontStyle) {
      style.fontStyle = cell.style.fontStyle;
    }
    if (cell.style.textAlign) {
      style.textAlign = cell.style.textAlign;
    }
    return style;
  };

  // Get cell value to display
  const getCellDisplayValue = (cellId) => {
    const cell = cells[cellId];
    if (!cell) return '';
    return cell.value !== undefined && cell.value !== null ? String(cell.value) : '';
  };

  const handleScroll = (e) => {
    setScrollPosition({
      x: e.target.scrollLeft,
      y: e.target.scrollTop
    });
  };

  // Scroll to selected cell
  useEffect(() => {
    if (selectedCell && gridRef.current) {
      const match = selectedCell.match(/([A-Z]+)(\d+)/);
      if (match) {
        const colStr = match[1];
        const row = parseInt(match[2]);
        
        let col = 0;
        for (let i = 0; i < colStr.length; i++) {
          col = col * 26 + (colStr.charCodeAt(i) - 64);
        }
        col = col - 1;

        const cellElement = gridRef.current.querySelector(
          `[data-cell-id="${selectedCell}"]`
        );
        if (cellElement) {
          cellElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
      }
    }
  }, [selectedCell]);

  return (
    <div className="grid-container" ref={gridRef} onScroll={handleScroll}>
      <div className="grid-content" style={{ width: HEADER_WIDTH + COLS * CELL_WIDTH, height: HEADER_HEIGHT + ROWS * CELL_HEIGHT }}>
        {/* Column headers */}
        <div className="grid-header-row" style={{ width: HEADER_WIDTH + COLS * CELL_WIDTH, height: HEADER_HEIGHT }}>
          <div className="grid-corner" style={{ width: HEADER_WIDTH, height: HEADER_HEIGHT }}></div>
          {Array.from({ length: COLS }, (_, col) => (
            <div
              key={col}
              className="grid-header-cell"
              style={{ width: CELL_WIDTH, height: HEADER_HEIGHT, left: HEADER_WIDTH + col * CELL_WIDTH }}
            >
              {getColumnLabel(col)}
            </div>
          ))}
        </div>

        {/* Row headers and cells */}
        {Array.from({ length: ROWS }, (_, rowIndex) => {
          const row = rowIndex + 1;
          return (
            <div key={row} className="grid-row" style={{ height: CELL_HEIGHT, top: HEADER_HEIGHT + rowIndex * CELL_HEIGHT }}>
              {/* Row header */}
              <div
                className="grid-header-cell grid-row-header"
                style={{ width: HEADER_WIDTH, height: CELL_HEIGHT }}
              >
                {row}
              </div>

              {/* Cells */}
              {Array.from({ length: COLS }, (_, colIndex) => {
                const cellId = getCellId(colIndex, row);
                const isSelected = selectedCell === cellId;
                const isEditing = editingCell === cellId;
                const cellStyle = getCellStyle(cellId);
                const displayValue = getCellDisplayValue(cellId);

                return (
                  <div
                    key={cellId}
                    data-cell-id={cellId}
                    className={`grid-cell ${isSelected ? 'selected' : ''} ${isEditing ? 'editing' : ''}`}
                    style={{
                      width: CELL_WIDTH,
                      height: CELL_HEIGHT,
                      left: HEADER_WIDTH + colIndex * CELL_WIDTH,
                      ...cellStyle
                    }}
                    onClick={() => onCellSelect(cellId)}
                    onDoubleClick={() => onCellDoubleClick(cellId)}
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        className="grid-cell-input"
                        value={editValue}
                        onChange={(e) => onCellEdit(cellId, e.target.value)}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span className="grid-cell-value">{displayValue}</span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Grid;

