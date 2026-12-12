// The Studio record already contains a complete project. New saves commit that
// record atomically; the original opening record remains a compatibility copy.
export const SCENARIO_STUDIO_KEY = 'promptcraft_scenario_studio_v1';
export const SCENARIO_SAVE_VERSION = 1;

export function scenarioSnapshotMain(record) {
  if (!record || !Object.hasOwn(record, 'scenarioSaveVersion')) return null;
  if (
    record.scenarioSaveVersion !== SCENARIO_SAVE_VERSION ||
    record.version !== 1 ||
    !record.state ||
    typeof record.state !== 'object' ||
    Array.isArray(record.state) ||
    record.state.version !== 1 ||
    typeof record.state.scenarioId !== 'string' ||
    !Number.isInteger(record.state.contentVersion) ||
    typeof record.state.sceneId !== 'string' ||
    !record.workspace ||
    typeof record.workspace !== 'object' ||
    Array.isArray(record.workspace) ||
    !record.creative ||
    typeof record.creative !== 'object' ||
    Array.isArray(record.creative)
  )
    throw Error('Unsupported or damaged Scenario snapshot.');
  return JSON.stringify(record.state);
}

export function readScenarioMain(storage, mainKey) {
  let record;
  try {
    record = JSON.parse(storage.getItem(SCENARIO_STUDIO_KEY) || 'null');
  } catch {
    // Legacy opening/replay readers did not depend on Studio extras. The Studio
    // adapter still reports malformed extras and prevents overwriting them.
    return storage.getItem(mainKey);
  }
  return scenarioSnapshotMain(record) ?? storage.getItem(mainKey);
}
