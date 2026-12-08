# Production image: the game is static, so a tiny Node server serves it with a health endpoint.
FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=8080
WORKDIR /app

COPY server.js index.html style.css game.js app.js favicon.svg ./

RUN addgroup -S app && adduser -S app -G app && chown -R app:app /app
USER app

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
