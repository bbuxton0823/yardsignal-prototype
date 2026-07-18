import assert from "node:assert/strict";
import test from "node:test";

import {
  averageIncludedConfidence,
  finishedInventoryForObservation,
  isObservationReviewable,
  localExportFormats,
  upsertDraftInventorySignal,
} from "../app/lib/ops-helpers.ts";
import {
  demoCustomers,
  demoFacilities,
  demoObservations,
  demoSignals,
} from "../app/data/demo-ops.ts";

test("exports only the finished-goods zone as finished inventory", () => {
  const mesa = demoFacilities.find((facility) => facility.id === "mesa");
  const observation = demoObservations.find((item) => item.facilityId === "mesa");
  assert.ok(mesa);
  assert.ok(observation);
  assert.equal(finishedInventoryForObservation(mesa, observation), 292);
  assert.equal(observation.totalIncludedCount, 428);
});

test("limits local formats to formats the customer is entitled to receive", () => {
  const northstar = demoCustomers.find((customer) => customer.id === "customer-northstar");
  const prairie = demoCustomers.find((customer) => customer.id === "customer-prairie");
  assert.deepEqual(localExportFormats(northstar?.deliveryFormats ?? []), ["csv", "json"]);
  assert.deepEqual(localExportFormats(prairie?.deliveryFormats ?? []), ["csv"]);
});

test("keeps returned observations out of the human review queue", () => {
  assert.equal(isObservationReviewable("draft"), true);
  assert.equal(isObservationReviewable("needs_review"), true);
  assert.equal(isObservationReviewable("approved"), false);
  assert.equal(isObservationReviewable("rejected"), false);
});

test("averages only the zones currently included in the count", () => {
  const facility = structuredClone(demoFacilities.find((item) => item.id === "fargo"));
  const observation = demoObservations.find((item) => item.facilityId === "fargo");
  assert.ok(facility);
  assert.ok(observation);
  const excluded = facility.zones.find((zone) => zone.type === "excluded");
  assert.ok(excluded);
  excluded.included = true;
  assert.equal(averageIncludedConfidence(facility, observation), 92);
});

test("recalculates only a related draft inventory signal", () => {
  const qualitySignal = demoSignals.find((signal) => signal.type === "observation_quality");
  assert.ok(qualitySignal);
  const generatedSignal = {
    ...qualitySignal,
    id: "new-inventory-signal",
    type: "inventory_drawdown",
    title: "Draft fictional inventory drawdown",
    priorValue: 205,
    currentValue: 198,
    unit: "units",
  };
  const withNewInventorySignal = upsertDraftInventorySignal([qualitySignal], generatedSignal);
  assert.equal(withNewInventorySignal.length, 2);
  assert.equal(withNewInventorySignal[1], qualitySignal);
  assert.equal(withNewInventorySignal[0].type, "inventory_drawdown");

  const existingInventorySignal = demoSignals.find((signal) => signal.facilityId === "fargo");
  assert.ok(existingInventorySignal);
  const correctedSignal = {
    ...generatedSignal,
    observationId: existingInventorySignal.observationId,
  };
  const replacedInventorySignal = upsertDraftInventorySignal(
    [qualitySignal, existingInventorySignal],
    correctedSignal,
  );
  assert.equal(replacedInventorySignal.length, 2);
  assert.equal(replacedInventorySignal[0], qualitySignal);
  assert.equal(replacedInventorySignal[1].id, existingInventorySignal.id);
  assert.equal(replacedInventorySignal[1].type, "inventory_drawdown");
  assert.equal(replacedInventorySignal[1].title, "Draft fictional inventory drawdown");
});
