FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN mkdir -p uploads/raw uploads/processed

CMD ["npm", "run", "dev"]
