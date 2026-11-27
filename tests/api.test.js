import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";

async function withServer(run) {
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("GET /api/health responde ok", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "orbe-site");
  });
});

test("GET /api/plans devolve três planos com preços", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/plans`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.currency, "BRL");
    assert.equal(body.plans.length, 3);
    const featured = body.plans.filter((plan) => plan.highlighted);
    assert.equal(featured.length, 1);
    assert.equal(featured[0].id, "time");
    for (const plan of body.plans) {
      assert.equal(typeof plan.monthlyPrice, "number");
      assert.ok(plan.yearlyPrice < plan.monthlyPrice);
      assert.ok(plan.features.length >= 3);
    }
  });
});

test("POST /api/contact aceita mensagem válida", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Ana Ribeiro",
        email: "ana@exemplo.com",
        message: "Quero entender como o Orbe funciona para um time de 12 pessoas.",
      }),
    });
    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.match(body.id, /^[0-9a-f-]{36}$/);
    assert.ok(body.receivedAt);
  });
});

test("POST /api/contact rejeita dados inválidos", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "A", email: "nao-e-email", message: "curta" }),
    });
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error, "validation_failed");
    assert.ok(body.fields.name);
    assert.ok(body.fields.email);
    assert.ok(body.fields.message);
  });
});

test("endpoint desconhecido em /api responde 404 JSON", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/inexistente`);
    assert.equal(response.status, 404);
    const body = await response.json();
    assert.equal(body.error, "not_found");
  });
});
