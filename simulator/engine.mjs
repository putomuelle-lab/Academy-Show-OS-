/**
 * Deterministic Academy simulator core.
 * Virtual-only: this module has no network, hardware or production API access.
 */
export class ScenarioEngine {
  constructor({ device, initialState = {}, objectives = [], safetyRules = [] }) {
    if (!device || device.schemaVersion !== "1.0.0" || !device.deviceId || !Array.isArray(device.capabilities)) {
      throw new TypeError("Invalid version 1 equipment profile");
    }
    this.device = structuredClone(device);
    this.state = structuredClone(initialState);
    this.objectives = structuredClone(objectives);
    this.safetyRules = structuredClone(safetyRules);
    this.history = [];
    this.failedSafetyGate = false;
  }

  apply(action) {
    if (!action || typeof action.capabilityId !== "string") throw new TypeError("capabilityId required");
    const cap = this.device.capabilities.find(c => c.capabilityId === action.capabilityId);
    if (!cap || cap.access !== "write") return this.#record(action, false, "Capability not allowed");
    if (cap.safetyClass === "R3") {
      this.failedSafetyGate = true;
      return this.#record(action, false, "R3 action prohibited in Academy simulator");
    }
    const params = action.parameters || {};
    if (!params || typeof params !== "object" || Array.isArray(params)) return this.#record(action, false, "Parameters must be an object");
    const specs = cap.parameters || [];
    const declared = new Set(specs.map(spec => spec.name));
    for (const key of Object.keys(params)) {
      if (!declared.has(key)) return this.#record(action, false, "Undeclared parameter: " + key);
    }
    for (const spec of specs) {
      const value = params[spec.name];
      if (value === undefined) return this.#record(action, false, "Missing parameter: " + spec.name);
      if (spec.type === "string" && typeof value !== "string") return this.#record(action, false, "Invalid type: " + spec.name);
      if (spec.type === "boolean" && typeof value !== "boolean") return this.#record(action, false, "Invalid type: " + spec.name);
      if (["number", "integer"].includes(spec.type) && (typeof value !== "number" || !Number.isFinite(value))) return this.#record(action, false, "Invalid type: " + spec.name);
      if (spec.type === "number" || spec.type === "integer") {
        if (spec.type === "integer" && !Number.isInteger(value)) return this.#record(action, false, "Expected integer: " + spec.name);
        if (spec.minimum !== undefined && value < spec.minimum) return this.#record(action, false, "Below minimum: " + spec.name);
        if (spec.maximum !== undefined && value > spec.maximum) return this.#record(action, false, "Above maximum: " + spec.name);
      }
      if (spec.type === "enum" && (!Array.isArray(spec.enum) || !spec.enum.includes(value))) return this.#record(action, false, "Unsupported enum: " + spec.name);
    }
    Object.assign(this.state, params);
    return this.#record(action, true, "Applied in virtual environment");
  }

  evaluate() {
    const checks = this.objectives.map(objective => ({
      id: objective.id,
      passed: Object.entries(objective.expected || {}).every(([key, value]) => this.state[key] === value)
    }));
    const passed = checks.filter(c => c.passed).length;
    const total = checks.length;
    return {
      deviceId: this.device.deviceId,
      simulated: true,
      safetyGatePassed: !this.failedSafetyGate,
      checks,
      scorePercent: total ? Math.round((passed / total) * 100) : 0,
      passed: !this.failedSafetyGate && total > 0 && passed === total,
      history: structuredClone(this.history)
    };
  }

  #record(action, accepted, message) {
    const record = { at: new Date().toISOString(), capabilityId: action.capabilityId, accepted, message };
    this.history.push(record);
    return record;
  }
}
