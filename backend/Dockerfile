FROM node:20-alpine
WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm ci

# Copy application source
COPY . .

EXPOSE 3000

# Dev mode with hot reload; compose bind-mounts ./backend over /app
CMD ["npm", "run", "start:dev"]
