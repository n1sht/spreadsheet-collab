# Multi-stage build for production
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Install dependencies
RUN npm run install-all

# Copy source files
COPY . .

# Build client
WORKDIR /app/client
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY server/package*.json ./server/

# Install production dependencies only
RUN npm install && cd server && npm install --production

# Copy built files
COPY --from=builder /app/server ./server
COPY --from=builder /app/client/build ./client/build

# Expose port
EXPOSE 5000

# Start server
WORKDIR /app
CMD ["npm", "start"]

