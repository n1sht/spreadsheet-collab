class FormulaEngine {
  constructor() {
    this.functions = {
      SUM: this.sum.bind(this),
      AVERAGE: this.average.bind(this),
      MAX: this.max.bind(this),
      MIN: this.min.bind(this),
      COUNT: this.count.bind(this),
      IF: this.if.bind(this),
      CONCAT: this.concat.bind(this),
      UPPER: this.upper.bind(this),
      LOWER: this.lower.bind(this)
    };
  }

  // Evaluate a formula
  evaluate(formula, cells, currentCellId) {
    try {
      // Remove = sign if present
      formula = formula.trim();
      if (formula.startsWith('=')) {
        formula = formula.substring(1);
      }

      // Check if it's a function call
      const functionMatch = formula.match(/^([A-Z]+)\((.+)\)$/);
      if (functionMatch) {
        const [, funcName, args] = functionMatch;
        if (this.functions[funcName]) {
          return this.functions[funcName](args, cells, currentCellId);
        }
      }

      // Check if it's a cell reference or range
      if (this.isCellReference(formula)) {
        return this.getCellValue(formula, cells);
      }

      // Check if it's a range (e.g., A1:A5)
      if (formula.includes(':')) {
        return this.evaluateRange(formula, cells);
      }

      // Try to evaluate as arithmetic expression
      return this.evaluateExpression(formula, cells, currentCellId);
    } catch (error) {
      console.error('Formula evaluation error:', error);
      return '#ERROR!';
    }
  }

  // Check if string is a cell reference
  isCellReference(str) {
    return /^[A-Z]+\d+$/.test(str);
  }

  // Get cell value
  getCellValue(cellRef, cells) {
    const cell = cells.get(cellRef);
    if (!cell) return 0;
    
    // If cell has a formula, return its evaluated value
    if (cell.formula) {
      return cell.value;
    }
    
    // Try to parse as number
    const numValue = parseFloat(cell.value);
    return isNaN(numValue) ? cell.value : numValue;
  }

  // Evaluate a range (e.g., A1:A5)
  evaluateRange(range, cells) {
    const [start, end] = range.split(':');
    const values = this.getRangeValues(start, end, cells);
    return values;
  }

  // Get values from a range
  getRangeValues(startCell, endCell, cells) {
    const values = [];
    const startCol = this.getColumnIndex(startCell);
    const startRow = parseInt(startCell.match(/\d+/)[0]);
    const endCol = this.getColumnIndex(endCell);
    const endRow = parseInt(endCell.match(/\d+/)[0]);

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const cellRef = this.getCellReference(col, row);
        const value = this.getCellValue(cellRef, cells);
        values.push(value);
      }
    }

    return values;
  }

  // Get column index from cell reference (A=0, B=1, etc.)
  getColumnIndex(cellRef) {
    const colStr = cellRef.match(/[A-Z]+/)[0];
    let index = 0;
    for (let i = 0; i < colStr.length; i++) {
      index = index * 26 + (colStr.charCodeAt(i) - 64);
    }
    return index - 1;
  }

  // Get cell reference from column and row
  getCellReference(col, row) {
    let colStr = '';
    let colNum = col + 1;
    while (colNum > 0) {
      colNum--;
      colStr = String.fromCharCode(65 + (colNum % 26)) + colStr;
      colNum = Math.floor(colNum / 26);
    }
    return colStr + row;
  }

  // Evaluate arithmetic expression
  evaluateExpression(expr, cells, currentCellId) {
    // Replace cell references with values
    expr = expr.replace(/([A-Z]+\d+)/g, (match) => {
      const value = this.getCellValue(match, cells);
      return typeof value === 'number' ? value : `"${value}"`;
    });

    try {
      // Safe evaluation (in production, use a proper expression parser)
      return Function(`"use strict"; return (${expr})`)();
    } catch (error) {
      return '#ERROR!';
    }
  }

  // Get dependencies from formula
  getDependencies(formula) {
    const dependencies = [];
    const cellRefRegex = /([A-Z]+\d+)/g;
    let match;

    while ((match = cellRefRegex.exec(formula)) !== null) {
      dependencies.push(match[1]);
    }

    return [...new Set(dependencies)]; // Remove duplicates
  }

  // SUM function
  sum(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    return values.reduce((sum, val) => {
      const num = parseFloat(val);
      return sum + (isNaN(num) ? 0 : num);
    }, 0);
  }

  // AVERAGE function
  average(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    const numbers = values.map(v => parseFloat(v)).filter(n => !isNaN(n));
    return numbers.length > 0 ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0;
  }

  // MAX function
  max(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    const numbers = values.map(v => parseFloat(v)).filter(n => !isNaN(n));
    return numbers.length > 0 ? Math.max(...numbers) : 0;
  }

  // MIN function
  min(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    const numbers = values.map(v => parseFloat(v)).filter(n => !isNaN(n));
    return numbers.length > 0 ? Math.min(...numbers) : 0;
  }

  // COUNT function
  count(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    return values.filter(v => v !== null && v !== undefined && v !== '').length;
  }

  // IF function
  if(args, cells, currentCellId) {
    const parts = this.splitArguments(args);
    if (parts.length < 2) return '#ERROR!';
    
    const condition = this.evaluateExpression(parts[0], cells, currentCellId);
    const trueValue = parts[1];
    const falseValue = parts[2] || '';

    return condition ? trueValue : falseValue;
  }

  // CONCAT function
  concat(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    return values.map(v => String(v)).join('');
  }

  // UPPER function
  upper(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    return values.map(v => String(v).toUpperCase()).join('');
  }

  // LOWER function
  lower(args, cells, currentCellId) {
    const values = this.parseArguments(args, cells);
    return values.map(v => String(v).toLowerCase()).join('');
  }

  // Parse function arguments
  parseArguments(args, cells) {
    if (args.includes(':')) {
      // Range
      return this.evaluateRange(args, cells);
    } else {
      // Comma-separated values or cell references
      return this.splitArguments(args).map(arg => {
        arg = arg.trim();
        if (this.isCellReference(arg)) {
          return this.getCellValue(arg, cells);
        }
        // Remove quotes if present
        if ((arg.startsWith('"') && arg.endsWith('"')) || 
            (arg.startsWith("'") && arg.endsWith("'"))) {
          return arg.slice(1, -1);
        }
        return parseFloat(arg) || arg;
      });
    }
  }

  // Split arguments by comma (handling nested parentheses)
  splitArguments(str) {
    const args = [];
    let current = '';
    let depth = 0;

    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      if (char === '(') depth++;
      else if (char === ')') depth--;
      else if (char === ',' && depth === 0) {
        args.push(current.trim());
        current = '';
        continue;
      }
      current += char;
    }
    if (current.trim()) args.push(current.trim());
    return args;
  }
}

module.exports = FormulaEngine;

