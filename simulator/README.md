# SHOW OS Academy — Universal Equipment Simulator

Academy simulator contract: use `shared/equipment-capability.schema.json` and only deterministic virtual devices. No production credentials, LAN discovery or hardware writes are allowed.

## Domains

Sound, lighting, video, LED, networking, show control, intercom, rigging, power and infrastructure.

## Scenario lifecycle

1. Load a versioned virtual equipment profile.
2. Validate every student operation against declared capabilities and parameter ranges.
3. Apply state transitions to the simulator only.
4. Compare resulting state with the scenario objective.
5. Record attempt evidence, action history, hints and rubric results for instructor review.

Every practical assessment must include objective, topology, constraints, allowed actions, expected state, safety gate, scoring rubric and recovery exercise. An unsafe action fails the safety gate regardless of technical score.

This folder defines the implementation boundary; it does not claim that existing course records or progress have already been migrated.
