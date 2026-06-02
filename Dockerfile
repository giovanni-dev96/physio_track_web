# Use Node 22 Alpine for a small, secure, and compatible footprint
FROM node:22-alpine AS base

# Install dependencies (same as before)
FROM base AS deps
# RUN apk add --no-generated libc6-compat # Often needed for Prisma on Alpine
WORKDIR /app
COPY package*.json ./
RUN npm install

# Build the app
FROM base AS builder
WORKDIR /app
# 1. Copy dependencies from the deps stage
COPY --from=deps /app/node_modules ./node_modules
# 2. Copy your schema file specifically
COPY prisma ./prisma/
# 3. Generate the client BEFORE copying the rest of the source
RUN npx prisma generate
# 4. Now copy the rest of your code
COPY . .
# 5. Build the Next.js app
RUN npm run build

# Run the app
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

# Automatically leverage output tracing to reduce image size 
# (Optional: setup 'output: "standalone"' in next.config.js for even smaller images)
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

EXPOSE 3000
CMD ["npm", "start"]