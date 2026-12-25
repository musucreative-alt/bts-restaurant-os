FROM node:20-alpine
WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm ci

# Copy application source
COPY . .

EXPOSE 5173

# Vite dev server, bound to all interfaces for Docker networking
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
