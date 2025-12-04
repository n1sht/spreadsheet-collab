import React, { useState } from 'react';
import axios from 'axios';
import './Toolbar.css';

function Toolbar({ spreadsheetId }) {
  const [exporting, setExporting] = useState(false);

  const handleExportCSV = async () => {
    try {
      setExporting(true);
      const response = await axios.get(
        `/api/spreadsheet/${spreadsheetId}/export/csv`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `spreadsheet-${spreadsheetId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      const response = await axios.get(
        `/api/spreadsheet/${spreadsheetId}/export/excel`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `spreadsheet-${spreadsheetId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export Excel');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <h1 className="toolbar-title">📊 Collaborative Spreadsheet</h1>
      </div>
      <div className="toolbar-right">
        <button
          className="toolbar-button"
          onClick={handleExportCSV}
          disabled={exporting}
        >
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
        <button
          className="toolbar-button"
          onClick={handleExportExcel}
          disabled={exporting}
        >
          {exporting ? 'Exporting...' : 'Export Excel'}
        </button>
        <div className="toolbar-info">
          Spreadsheet ID: <code>{spreadsheetId}</code>
        </div>
      </div>
    </div>
  );
}

export default Toolbar;

