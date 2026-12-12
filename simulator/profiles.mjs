/**
 * Starter virtual equipment profiles for Academy exercises.
 * They are synthetic training fixtures, not manufacturer compatibility claims.
 */
const base = (deviceId, domain, model, capabilities) => ({
  schemaVersion: "1.0.0",
  deviceId,
  domain,
  manufacturer: "SHOW OS Academy",
  model,
  firmwareVersion: "simulated",
  adapter: { adapterId: "academy.sim.v1", version: "1.0.0", transport: "simulator", supportStatus: "simulated" },
  capabilities,
  safety: { class: "R1", humanApprovalRequired: true, localOverrideRequired: true }
});

export const virtualEquipmentProfiles = [
  base("academy-so-console-01", "sound", "Virtual Digital Mixing Console", [
    { capabilityId: "sound.set-channel-gain", operation: "set-channel-gain", access: "write", safetyClass: "R1", parameters: [{ name: "channel", type: "integer", minimum: 1, maximum: 64 }, { name: "gainDb", type: "number", minimum: -80, maximum: 24 }] },
    { capabilityId: "sound.read-meter", operation: "read-meter", access: "read", safetyClass: "R0" }
  ]),
  base("academy-lx-console-01", "lighting", "Virtual Lighting Console", [
    { capabilityId: "lighting.set-dimmer", operation: "set-dimmer", access: "write", safetyClass: "R1", parameters: [{ name: "fixture", type: "integer", minimum: 1, maximum: 512 }, { name: "level", type: "integer", minimum: 0, maximum: 100 }] },
    { capabilityId: "lighting.read-universe", operation: "read-universe", access: "read", safetyClass: "R0" }
  ]),
  base("academy-video-switcher-01", "video", "Virtual Video Switcher", [
    { capabilityId: "video.select-input", operation: "select-input", access: "write", safetyClass: "R2", parameters: [{ name: "input", type: "enum", enum: ["A", "B", "C", "D"] }] },
    { capabilityId: "video.read-format", operation: "read-format", access: "read", safetyClass: "R0" }
  ]),
  base("academy-led-processor-01", "led", "Virtual LED Processor", [
    { capabilityId: "led.set-test-pattern", operation: "set-test-pattern", access: "write", safetyClass: "R1", parameters: [{ name: "pattern", type: "enum", enum: ["black", "white", "grid", "red", "green", "blue"] }] },
    { capabilityId: "led.read-mapping", operation: "read-mapping", access: "read", safetyClass: "R0" }
  ]),
  base("academy-network-switch-01", "network", "Virtual Managed Switch", [
    { capabilityId: "network.set-vlan", operation: "set-vlan", access: "write", safetyClass: "R2", parameters: [{ name: "port", type: "integer", minimum: 1, maximum: 48 }, { name: "vlan", type: "integer", minimum: 1, maximum: 4094 }] },
    { capabilityId: "network.read-interfaces", operation: "read-interfaces", access: "read", safetyClass: "R0" }
  ])
];
