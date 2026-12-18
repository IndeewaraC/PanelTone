import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "./app.js";

test("health endpoint responds without requiring database or OpenAI credentials", async () => {
  const app = buildApp();
  try {
    const response = await app.inject({ method: "GET", url: "/api/health" });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), { status: "ok", service: "paneltone-api" });
  } finally {
    await app.close();
  }
});

test("supplier catalog distinguishes names from connected formula data", async () => {
  const app = buildApp();
  try {
    const response = await app.inject({ method: "GET", url: "/api/suppliers/" });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().items.length, 4);
    assert.equal(response.json().referenceDataStatus, "not_connected");
    assert.equal(
      (await app.inject({ method: "POST", url: "/api/analysis", payload: {} })).statusCode,
      404,
    );
  } finally {
    await app.close();
  }
});
