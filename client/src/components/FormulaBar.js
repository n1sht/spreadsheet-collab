import React, { useEffect, useRef } from 'react';
import './FormulaBar.css';

function FormulaBar({ cellId, value, isFormula, onChange, onCommit, editing }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onCommit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      // Reset value (handled by parent)
    }
  };

  return (
    <div className="formula-bar">
      <div className="formula-bar-label">
        {cellId}
        {isFormula && <span className="formula-indicator">=</span>}
      </div>
      <input
        ref={inputRef}
        type="text"
        className="formula-bar-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={onCommit}
        placeholder={editing ? "Enter value or formula (e.g., =SUM(A1:A5))" : ""}
      />
    </div>
  );
}

export default FormulaBar;

