# Use the same Node.js version as our local environment.
FROM node:26.13.0-bookworm-slim

# Set the application working directory.
WORKDIR /app

# Disable Next.js telemetry inside the container.
ENV NEXT_TELEMETRY_DISABLED=1

# Match the npm version used during development.
RUN npm install -g npm@12.2.3

# Copy dependency configuration first.
COPY package.json package-lock.json ./

# Install dependencies using the exact lockfile.
RUN npm ci

# Copy the remaining frontend source code.
COPY . .

# Document the frontend port.
EXPOSE 3000

# Start the Next.js development server.
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]