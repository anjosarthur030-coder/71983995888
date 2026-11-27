import { createApp } from "./app.js";

const port = Number(process.env.PORT || 3000);
const host = "0.0.0.0";

const server = createApp().listen(port, host, () => {
  console.log(`[orbe] site disponível em http://${host}:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
