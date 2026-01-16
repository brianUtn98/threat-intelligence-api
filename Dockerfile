FROM node:20-alpine AS builder

RUN apk add --no-cache python3 make g++

WORKDIR /app

RUN corepack enable

COPY package.json yarn.lock .yarnrc.yml ./

RUN yarn install --immutable

COPY tsconfig.json ./
COPY src ./src

RUN yarn build

FROM node:20-alpine

RUN apk add --no-cache python3 make g++

WORKDIR /app

RUN corepack enable

COPY package.json yarn.lock .yarnrc.yml ./

RUN yarn install --immutable

COPY --from=builder /app/dist ./dist

COPY db ./db

EXPOSE 3000

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

CMD ["node", "dist/index.js"]
