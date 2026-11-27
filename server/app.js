import express from "express";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "..", "dist");

const PLANS = [
  {
    id: "essencial",
    name: "Essencial",
    tagline: "Para quem está começando a organizar o time.",
    monthlyPrice: 29,
    yearlyPrice: 23,
    seats: "até 5 pessoas",
    highlighted: false,
    features: [
      "Quadros e listas ilimitados",
      "3 projetos ativos",
      "Checklists e prazos",
      "Aplicativo web e mobile",
    ],
  },
  {
    id: "time",
    name: "Time",
    tagline: "O plano mais escolhido por equipes em crescimento.",
    monthlyPrice: 79,
    yearlyPrice: 63,
    seats: "até 20 pessoas",
    highlighted: true,
    features: [
      "Projetos ilimitados",
      "Automações e regras",
      "Relatórios em tempo real",
      "Integrações com Slack e GitHub",
      "Histórico de 12 meses",
    ],
  },
  {
    id: "escala",
    name: "Escala",
    tagline: "Para operações que precisam de controle fino.",
    monthlyPrice: 189,
    yearlyPrice: 151,
    seats: "pessoas ilimitadas",
    highlighted: false,
    features: [
      "Tudo do plano Time",
      "SSO e permissões avançadas",
      "Painéis personalizados",
      "Suporte prioritário em até 2h",
      "Ambiente de testes dedicado",
    ],
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const MAX_MESSAGES = 500;
const messages = [];
const hits = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;

function validateContact(body) {
  const errors = {};
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || name.length > 80) {
    errors.name = "Informe um nome entre 2 e 80 caracteres.";
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    errors.email = "Informe um e-mail válido.";
  }
  if (message.length < 10 || message.length > 2000) {
    errors.message = "Escreva uma mensagem entre 10 e 2000 caracteres.";
  }

  return { errors, value: { name, email, message } };
}

function rateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || "unknown";
  const entry = hits.get(key);

  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    return next();
  }

  entry.count += 1;
  if (entry.count > RATE_LIMIT) {
    res.set("Retry-After", String(Math.ceil((entry.start + RATE_WINDOW_MS - now) / 1000)));
    return res.status(429).json({
      error: "rate_limited",
      message: "Muitas tentativas em pouco tempo. Tente novamente em instantes.",
    });
  }

  return next();
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);
  app.use(express.json({ limit: "32kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "orbe-site",
      uptimeSeconds: Math.round(process.uptime()),
      messagesReceived: messages.length,
    });
  });

  app.get("/api/plans", (_req, res) => {
    res.set("Cache-Control", "public, max-age=300");
    res.json({
      currency: "BRL",
      billingOptions: ["monthly", "yearly"],
      plans: PLANS,
    });
  });

  app.post("/api/contact", rateLimit, (req, res) => {
    const { errors, value } = validateContact(req.body);

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: "validation_failed",
        message: "Revise os campos destacados e envie novamente.",
        fields: errors,
      });
    }

    const record = {
      id: randomUUID(),
      ...value,
      receivedAt: new Date().toISOString(),
    };

    messages.push(record);
    if (messages.length > MAX_MESSAGES) {
      messages.splice(0, messages.length - MAX_MESSAGES);
    }

    return res.status(201).json({
      ok: true,
      id: record.id,
      receivedAt: record.receivedAt,
      message: "Recebemos sua mensagem. Respondemos em até um dia útil.",
    });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "not_found", message: "Endpoint não encontrado." });
  });

  app.use(
    express.static(distDir, {
      index: false,
      maxAge: "1h",
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    }),
  );

  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      return res.status(405).json({ error: "method_not_allowed" });
    }
    return res.sendFile(path.join(distDir, "index.html"), (error) => {
      if (error) {
        next(
          Object.assign(new Error("Build do cliente não encontrado. Rode `npm run build`."), {
            status: 503,
          }),
        );
      }
    });
  });

  app.use((error, _req, res, _next) => {
    const status = error.status || 500;
    if (status >= 500) {
      console.error("[orbe] erro ao responder:", error.message);
    }
    res.status(status).json({
      error: status === 503 ? "client_build_missing" : "internal_error",
      message: error.message || "Erro inesperado.",
    });
  });

  return app;
}

export { PLANS };
