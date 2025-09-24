# Use the official Node.js image as the base image
FROM node:20

RUN mkdir -p /svr/app

# Set the working directory inside the container
WORKDIR /svr/app

# Copy package.json and package-lock.json to the working directory
COPY package*.json ./

# Install the application dependencies
RUN npm install

# Copy the rest of the application files
COPY . .

# Build the NestJS application
RUN npm run build

# Expose the application port
# Value set in .env file.
EXPOSE $BACKEND_PORT


# Command to run the application
CMD ["node", "dist/main"]