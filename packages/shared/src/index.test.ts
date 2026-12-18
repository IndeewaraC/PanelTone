import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { workOrderVersionSchema } from "./index.js";

const draft = (count = 3) => ({
  workOrderId: randomUUID(),
  version: 1,
  vehicle: { year: 2024, brand: "Toyota", model: "Camry" },
  countryCode: "CA",
  photoIds: Array.from({ length: count }, () => randomUUID()),
  supplierSystemId: "ppg-envirobase",
});

test("versions accept 3–8 distinct photos and reject counts outside that range", () => {
  for (const count of [3, 8])
    assert.equal(workOrderVersionSchema.safeParse(draft(count)).success, true);
  for (const count of [0, 2, 9])
    assert.equal(workOrderVersionSchema.safeParse(draft(count)).success, false);
});

test("versions reject repeated photographs and invalid version numbers", () => {
  const value = draft();
  const id = randomUUID();
  assert.equal(
    workOrderVersionSchema.safeParse({ ...value, photoIds: [id, id, id] }).success,
    false,
  );
  for (const version of [0, -1, 1.5]) {
    assert.equal(workOrderVersionSchema.safeParse({ ...value, version }).success, false);
  }
});

test("the save contract excludes a temporary colour preview", () => {
  assert.equal(
    workOrderVersionSchema.safeParse({ ...draft(), previewHex: "#718c9c" }).success,
    false,
  );
});
