import test from "node:test";
import assert from "node:assert/strict";
import { ScenarioEngine } from "../engine.mjs";

const device = {
  schemaVersion: "1.0.0", deviceId: "academy-virtual-led-01", domain: "led",
  manufacturer: "SHOW OS", model: "Academy LED Simulator",
  adapter: { adapterId: "academy.sim.v1", version: "1.0.0", transport: "simulator", supportStatus: "simulated" },
  capabilities: [
    { capabilityId: "led.set-brightness", access: "write", safetyClass: "R1", parameters: [{ name: "brightness", type: "integer", minimum: 0, maximum: 100 }] },
    { capabilityId: "rigging.move", access: "write", safetyClass: "R3" }
  ]
};

test("applies valid virtual operation and evaluates objective", () => {
  const engine = new ScenarioEngine({ device, initialState: { brightness: 0 }, objectives: [{ id: "brightness-target", expected: { brightness: 70 } }] });
  assert.equal(engine.apply({ capabilityId: "led.set-brightness", parameters: { brightness: 70 } }).accepted, true);
  const result = engine.evaluate();
  assert.equal(result.simulated, true);
  assert.equal(result.passed, true);
  assert.equal(result.scorePercent, 100);
});

test("rejects out-of-range values", () => {
  const engine = new ScenarioEngine({ device });
  assert.equal(engine.apply({ capabilityId: "led.set-brightness", parameters: { brightness: 120 } }).accepted, false);
});

test("unsafe R3 operation fails safety gate", () => {
  const engine = new ScenarioEngine({ device });
  engine.apply({ capabilityId: "rigging.move", parameters: { distance: 1 } });
  assert.equal(engine.evaluate().safetyGatePassed, false);
  assert.equal(engine.evaluate().passed, false);
});

test("undeclared capabilities cannot be executed", () => {
  const engine = new ScenarioEngine({ device });
  assert.equal(engine.apply({ capabilityId: "unknown.command" }).accepted, false);
});

test("rejects missing parameters", () => {
  const engine = new ScenarioEngine({ device });
  const result = engine.apply({ capabilityId: "led.set-brightness", parameters: {} });
  assert.equal(result.accepted, false);
  assert.match(result.message, /Missing parameter/);
});

test("rejects undeclared parameters", () => {
  const engine = new ScenarioEngine({ device });
  const result = engine.apply({ capabilityId: "led.set-brightness", parameters: { brightness: 70, bypass: true } });
  assert.equal(result.accepted, false);
  assert.match(result.message, /Undeclared parameter/);
});

test("rejects non-finite numeric values", () => {
  const engine = new ScenarioEngine({ device });
  const result = engine.apply({ capabilityId: "led.set-brightness", parameters: { brightness: Number.NaN } });
  assert.equal(result.accepted, false);
  assert.match(result.message, /Invalid type/);
});
