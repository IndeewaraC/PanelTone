import assert from "node:assert/strict";
import test from "node:test";
import OpenAI from "openai";
import { buildApp } from "./app.js";
import type { AnalysisOptions } from "./modules/analysis/routes.js";

const imageDataUrls = [
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOIqugBAAKOAV8/WSwGAAAAAElFTkSuQmCC",
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNIaZoGAALKAX23tvrYAAAAAElFTkSuQmCC",
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPI61kAAAMGAZuCMVE3AAAAAElFTkSuQmCC",
].map((data) => `data:image/png;base64,${data}`);
const analysisInput = { vehicle: { year: 2024, brand: "Toyota", model: "Camry" }, imageDataUrls };
const reviewResult = {
  model: "test-model",
  assessment: "Lighting is even. Include a neutral reference card.",
};
const localOrigin = { origin: "http://127.0.0.1:5173" };

function analysisApp(options: AnalysisOptions = {}) {
  return buildApp({
    getAnalysisStatus: () => ({ configured: true, model: "test-model", mode: "local-test" }),
    reviewPhotos: async () => reviewResult,
    ...options,
  });
}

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
      400,
    );
  } finally {
    await app.close();
  }
});

test("local analysis forwards validated photographs and returns an assessment", async () => {
  let calls = 0;
  const app = analysisApp({
    reviewPhotos: async (input) => {
      calls++;
      assert.deepEqual(input, analysisInput);
      return reviewResult;
    },
  });
  try {
    const response = await app.inject({
      method: "POST",
      url: "/api/analysis",
      headers: localOrigin,
      payload: analysisInput,
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), reviewResult);
    assert.equal(calls, 1);
  } finally {
    await app.close();
  }
});

test("analysis rejects invalid counts, duplicate images and disguised non-image content before calling OpenAI", async () => {
  let calls = 0;
  const app = analysisApp({
    reviewPhotos: async () => {
      calls++;
      return reviewResult;
    },
  });
  try {
    for (const images of [
      imageDataUrls.slice(0, 2),
      [...imageDataUrls, ...imageDataUrls, ...imageDataUrls],
      Array(3).fill(imageDataUrls[0]),
      imageDataUrls.map(
        (_, i) => `data:image/png;base64,${Buffer.from(`text${i}`).toString("base64")}`,
      ),
    ]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/analysis",
        payload: { ...analysisInput, imageDataUrls: images },
      });
      assert.equal(response.statusCode, 400);
    }
    assert.equal(calls, 0);
  } finally {
    await app.close();
  }
});

test("AI routes reject non-local addresses, hosts and cross-site browser requests", async () => {
  const app = analysisApp();
  try {
    for (const options of [
      { remoteAddress: "203.0.113.1", headers: localOrigin },
      { headers: { host: "outside.example", ...localOrigin } },
      { headers: { origin: "https://outside.example" } },
      { headers: { "sec-fetch-site": "cross-site" } },
    ]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/analysis",
        payload: analysisInput,
        ...options,
      });
      assert.equal(response.statusCode, 403);
    }
  } finally {
    await app.close();
  }
});

test("AI status exposes configuration readiness without credentials and missing keys produce an actionable error", async () => {
  const app = analysisApp({
    getAnalysisStatus: () => ({ configured: false, model: "test-model", mode: "local-test" }),
  });
  try {
    const status = await app.inject({ method: "GET", url: "/api/analysis/status" });
    assert.deepEqual(status.json(), { configured: false, model: "test-model", mode: "local-test" });
    const response = await app.inject({
      method: "POST",
      url: "/api/analysis",
      payload: analysisInput,
    });
    assert.equal(response.statusCode, 503);
    assert.equal(response.json().code, "AI_NOT_CONFIGURED");
  } finally {
    await app.close();
  }
});

test("provider authentication and quota failures never expose upstream error details", async () => {
  for (const [error, status, code] of [
    [
      new OpenAI.AuthenticationError(
        401,
        { message: "private-provider-details" },
        "private-provider-details",
        new Headers(),
      ),
      502,
      "OPENAI_AUTH",
    ],
    [
      new OpenAI.RateLimitError(
        429,
        { code: "insufficient_quota", message: "private-provider-details" },
        "private-provider-details",
        new Headers(),
      ),
      429,
      "OPENAI_LIMIT",
    ],
    [
      new OpenAI.RateLimitError(
        429,
        { code: "credit_balance_exhausted", message: "private-provider-details" },
        "private-provider-details",
        new Headers(),
      ),
      429,
      "OPENAI_LIMIT",
    ],
  ] as const) {
    const app = analysisApp({
      reviewPhotos: async () => {
        throw error;
      },
    });
    try {
      const response = await app.inject({
        method: "POST",
        url: "/api/analysis",
        payload: analysisInput,
      });
      assert.equal(response.statusCode, status);
      assert.equal(response.json().code, code);
      assert.equal(response.body.includes("private-provider-details"), false);
      if (error.code === "credit_balance_exhausted") {
        assert.match(response.json().message, /credit balance is exhausted/);
      }
    } finally {
      await app.close();
    }
  }
});

test("only one paid photo review can run at a time", async () => {
  let complete!: () => void;
  let started!: () => void;
  const entered = new Promise<void>((resolve) => {
    started = resolve;
  });
  const waiting = new Promise<void>((resolve) => {
    complete = resolve;
  });
  const app = analysisApp({
    reviewPhotos: async () => {
      started();
      await waiting;
      return reviewResult;
    },
  });
  try {
    const first = app
      .inject({ method: "POST", url: "/api/analysis", payload: analysisInput })
      .then((response) => response);
    await entered;
    const second = await app.inject({
      method: "POST",
      url: "/api/analysis",
      payload: analysisInput,
    });
    assert.equal(second.statusCode, 429);
    assert.equal(second.json().code, "AI_BUSY");
    complete();
    assert.equal((await first).statusCode, 200);
  } finally {
    complete();
    await app.close();
  }
});
