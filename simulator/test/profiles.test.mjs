import test from "node:test";
import assert from "node:assert/strict";
import { virtualEquipmentProfiles } from "../profiles.mjs";

test("starter equipment pack covers SO, LX, video, LED and network", () => {
  assert.deepEqual([...new Set(virtualEquipmentProfiles.map(p => p.domain))].sort(), ["led", "lighting", "network", "sound", "video"]);
});

test("all starter profiles use the shared schema version and simulator transport", () => {
  for (const profile of virtualEquipmentProfiles) {
    assert.equal(profile.schemaVersion, "1.0.0");
    assert.equal(profile.adapter.supportStatus, "simulated");
    assert.ok(profile.capabilities.length > 0);
    assert.ok(profile.capabilities.every(c => ["read", "write"].includes(c.access)));
    assert.ok(profile.capabilities.every(c => typeof c.operation === "string" && c.operation.length > 0));
    assert.equal(profile.safety.localOverrideRequired, true);
  }
});
