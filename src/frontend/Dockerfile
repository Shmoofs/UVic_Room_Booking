# Simple dev Dockerfile using Vite dev server
FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
ENV VITE_API_URL=http://localhost:4000
EXPOSE 3000
# --host exposes the dev server to the network
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]