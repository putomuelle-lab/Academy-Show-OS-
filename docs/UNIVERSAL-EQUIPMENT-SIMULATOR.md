# SHOW OS Academy — Universal Equipment Simulator & Training Contract

Status: implementation baseline for the December 2026 integration.
Branch: feature/universal-equipment-agent-2026-12

## Purpose

Academy trains operators across Sound (SO), Lighting (LX), Video, LED, Networking and Show Control. It shares the versioned equipment capability contract with SHOW OS but runs entirely against simulated devices unless a separately approved supervised training rig is explicitly paired.

## Learning areas

- SO: signal flow, consoles, stageboxes, patching, gain structure, routing, DSP, amplifiers, loudspeaker systems, RF and intercom.
- LX: DMX addressing, universes, Art-Net, sACN, patching, fixture modes, groups, palettes, cues, timecode and network troubleshooting.
- Video: signal formats, EDID, frame rates, scaling, routing, switching, genlock, sync, playback and capture.
- LED: pixel pitch, cabinet geometry, resolution, mapping, processor configuration, receiving chains, calibration, redundancy and fault diagnosis.
- Networking: IP addressing, VLANs, multicast, IGMP, PTP, bandwidth, NDI, Dante/AES67 and ST 2110 concepts.
- Show Control: OSC, MIDI, GPIO, timecode, cue stacks, event triggers and inter-system workflows.
- Operations: inventory, patch sheets, rack layouts, cable plans, risk assessment, commissioning, handover and incident response.

## Equipment model

Each training scenario consumes the same versioned device profile as SHOW OS: domain, manufacturer/model, firmware, protocol, capabilities, parameter schema, valid ranges, units, safety class, expected telemetry and known failure modes.

Build manufacturer/model profiles as data packs. Do not copy proprietary firmware, manuals or course content without permission. Link to licensed manufacturer documentation and use original explanations, exercises and simulations.

## Simulator behavior

- Simulated equipment exposes deterministic read/write APIs matching declared capabilities.
- Student actions are evaluated against expected state transitions, not only text answers.
- Provide normal, degraded, disconnected, misconfigured and fault-injection scenarios.
- Show signal flow and topology; allow patching, routing, parameter changes and diagnosis in a sandbox.
- Preserve scenario state, action history, hints and evidence for instructor review.
- Never send simulated commands to production devices.
- Clearly label AI-generated feedback as assistance; instructor/evaluator approval controls official certification.

## Assessment

Each practical task includes objective, starting topology, permitted tools, constraints, expected result, safety rules, scoring rubric, evidence and remediation. Score correctness, method, safety, verification, documentation and recovery. Unsafe actions fail the safety gate regardless of technical score.

## Agent roles

- Student: operate simulator and request hints.
- Instructor: create assignments, review attempts and provide feedback.
- Evaluator: assess practical evidence and approve outcomes.
- Administrator: manage courses, device packs and permissions.
- AI tutor: explain, guide and evaluate practice attempts; it cannot self-award an official certificate.

## Integration boundary

Academy may call shared read-only device-schema and simulator services. It must not reuse SHOW OS production credentials, secrets, tenant data or hardware control tokens. Production equipment control remains in SHOW OS with an explicitly paired local edge agent and human approval.

## Seven-day delivery gates

1. Audit course catalogue, auth, progress storage, tutor and deployment workflows.
2. Add the common device taxonomy and schema version.
3. Add simulator engine contracts and deterministic mock devices.
4. Build SO/LX/video/LED/networking scenario templates.
5. Add practical evaluations, evidence and instructor review.
6. Connect the web research agent for approved documentation research; keep hardware simulator isolated.
7. Test mobile/desktop, persistence, role authorization, AI failures, backup/restore and deployment rollback.

A seven-day release can provide the first complete cross-domain simulator foundation. Full vendor coverage requires individual compatibility testing and licensed documentation; it must not be advertised as universal plug-and-play support before that work is complete.
