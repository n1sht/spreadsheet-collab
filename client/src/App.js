import React, { useState, useEffect } from 'react';
import Spreadsheet from './components/Spreadsheet';
import Toolbar from './components/Toolbar';
import './App.css';

function App() {
  const [spreadsheetId] = useState(() => {
    // Use URL parameter or generate a new ID
    const params = new URLSearchParams(window.location.search);
    return params.get('id') || 'default-spreadsheet';
  });

  return (
    <div className="App">
      <Toolbar spreadsheetId={spreadsheetId} />
      <Spreadsheet spreadsheetId={spreadsheetId} />
    </div>
  );
}

export default App;

