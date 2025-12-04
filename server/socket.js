const { Server } = require('socket.io');
const SpreadsheetManager = require('./models/SpreadsheetManager');

let io;
const spreadsheetManager = new SpreadsheetManager();

function initializeSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.NODE_ENV === 'production' 
        ? false  // Same origin in production (React served from same server)
        : "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join a spreadsheet room
    socket.on('join-spreadsheet', (spreadsheetId) => {
      socket.join(spreadsheetId);
      const spreadsheet = spreadsheetManager.getSpreadsheet(spreadsheetId);
      
      // Convert cells Map to array for serialization
      const cellsArray = Array.from(spreadsheet.cells.entries());
      
      // Send current state to the new user
      socket.emit('spreadsheet-state', {
        id: spreadsheet.id,
        cells: cellsArray,
        historyIndex: spreadsheet.historyIndex,
        historyLength: spreadsheet.history.length
      });
      
      // Notify others about new user
      socket.to(spreadsheetId).emit('user-joined', socket.id);
      
      console.log(`User ${socket.id} joined spreadsheet ${spreadsheetId}`);
    });

    // Handle cell updates
    socket.on('cell-update', (data) => {
      const { spreadsheetId, cellId, value, formula, style } = data;
      
      // Update the spreadsheet model
      const updatedCell = spreadsheetManager.updateCell(
        spreadsheetId,
        cellId,
        { value, formula, style }
      );

      // Broadcast to all users in the room (except sender)
      socket.to(spreadsheetId).emit('cell-updated', {
        cellId,
        ...updatedCell,
        userId: socket.id
      });

      console.log(`Cell ${cellId} updated in spreadsheet ${spreadsheetId}`);
    });

    // Handle bulk updates (for paste operations)
    socket.on('bulk-update', (data) => {
      const { spreadsheetId, updates } = data;
      
      const updatedCells = spreadsheetManager.bulkUpdateCells(
        spreadsheetId,
        updates
      );

      socket.to(spreadsheetId).emit('bulk-updated', {
        updates: updatedCells,
        userId: socket.id
      });
    });

    // Handle version history (undo/redo)
    socket.on('apply-history', (data) => {
      const { spreadsheetId, historyIndex } = data;
      
      const spreadsheet = spreadsheetManager.applyHistory(
        spreadsheetId,
        historyIndex
      );

      // Convert cells Map to array for serialization
      const cellsArray = Array.from(spreadsheet.cells.entries());

      // Broadcast the entire spreadsheet state
      io.to(spreadsheetId).emit('spreadsheet-state', {
        id: spreadsheet.id,
        cells: cellsArray,
        historyIndex: spreadsheet.historyIndex,
        historyLength: spreadsheet.history.length
      });
    });

    // Handle cursor position
    socket.on('cursor-move', (data) => {
      const { spreadsheetId, cellId } = data;
      socket.to(spreadsheetId).emit('cursor-moved', {
        cellId,
        userId: socket.id
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
}

module.exports = { initializeSocket, getIO };

