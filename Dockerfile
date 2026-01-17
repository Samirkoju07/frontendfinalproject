# Use a Node.js image suitable for Next.js
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and lock file(s)
# Use a pattern that works for npm, yarn, or pnpm
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./

# Install dependencies
# Use a command that works based on the lock file present
RUN if [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
    elif [ -f package-lock.json ]; then npm ci; \
    elif [ -f pnpm-lock.yaml ]; then pnpm i --frozen-lockfile; \
    else npm ci; \
    fi

# Copy the rest of your application code
COPY . .

# Build the Next.js application
RUN npm run build

# Expose the port that Next.js serves on (default is 3000)
EXPOSE 3000

# Command to run the application
# This uses the 'start' script from your package.json
CMD ["npm", "start"]