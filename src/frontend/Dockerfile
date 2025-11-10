# Base image
FROM node:20

# Create app directory
WORKDIR /usr/src/app

# A wildcard is used to ensure both package.json AND package-lock.json are copied
COPY package*.json ./

# Install app dependencies
RUN npm install

# Bundle app source
COPY . .

# Copy the .env file
COPY dev.env .env

# Expose the port on which the app will run
EXPOSE 3000

# Creates a "dist" folder with the production build
RUN npm run build

CMD ["npm", "run", "start"]
