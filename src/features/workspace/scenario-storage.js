import { assignmentContext } from '../design/babbage-client.js';
import { loadState, saveState, clearState, STORAGE_KEY } from '../../app/storage.js';
import { discussionOpening } from '../opening/content.js';
import { readWorkspace, saveWorkspace, workspaceDefaults } from './storage.js';
import { creativeDefaults } from './creative.js';
import { workspacePanelIds } from './config.js';
import {
  SCENARIO_STUDIO_KEY,
  SCENARIO_SAVE_VERSION,
  scenarioSnapshotMain,
} from '../../app/scenario-record.js';

export { SCENARIO_STUDIO_KEY };
export function readScenarioStudio(storage = window.localStorage) {
  let extras, snapshotMain;
  try {
    const raw = storage.getItem(SCENARIO_STUDIO_KEY);
    extras = raw ? JSON.parse(raw) : null;
    if (extras && (extras.version !== 1 || !extras.workspace || !extras.creative))
      throw Error('Invalid scenario design');
    snapshotMain = scenarioSnapshotMain(extras);
  } catch {
    return {
      state: {
        ...loadState(discussionOpening, storage),
        experience: 'scenario',
        workspace: workspaceDefaults(),
        creative: creativeDefaults(),
      },
      error:
        'Your saved scenario design could not be read. It has not been overwritten. Open a compatible project backup or reset this scenario to start again.',
      exists: true,
    };
  }
  if (snapshotMain !== null) {
    const validated = readWorkspace({ getItem: () => JSON.stringify(extras) });
    if (validated.error) {
      validated.state.experience = 'scenario';
      return {
        ...validated,
        exists: true,
        error:
          'Your saved Scenario snapshot is damaged or incompatible. It has not been overwritten. Open a compatible project backup or reset this scenario to start again.',
      };
    }
  }
  // Pin one complete snapshot for all validation. Never combine a committed
  // Studio generation with a compatibility copy from another save attempt.
  const source = snapshotMain === null ? storage : { getItem: () => snapshotMain };
  let main = loadState(discussionOpening, source, extras?.workspace || null);
  if (snapshotMain === null && extras?.state) {
    const earlier = readWorkspace({ getItem: () => JSON.stringify(extras) });
    if (earlier.exists && !earlier.error) {
      // Old extras also carried a full project, but had no commit marker. If
      // the two valid records disagree, do not guess which edits were intended.
      // Ignore only the two legacy fields mirrored from workspace metadata.
      const comparable = (raw) => {
        const saved = JSON.parse(raw);
        if (!saved) throw Error('Missing legacy Scenario record.');
        saved.design = {
          ...saved.design,
          instructorPlan: extras.workspace.instructorPlan || '',
          feedbackClarifications: extras.workspace.openQuestions || '',
        };
        return loadState(
          discussionOpening,
          { getItem: () => JSON.stringify(saved) },
          extras.workspace,
        );
      };
      let recordsAgree = false;
      try {
        recordsAgree =
          JSON.stringify(comparable(storage.getItem(STORAGE_KEY) || 'null')) ===
          JSON.stringify(comparable(JSON.stringify(extras.state)));
      } catch {
        /* An unreadable mirror must not strand a valid full project. */
      }
      if (!recordsAgree) {
        earlier.state.experience = 'scenario';
        return {
          ...earlier,
          exists: true,
          recoveryAvailable: true,
          error:
            'Your older Scenario records disagree, possibly because a save was interrupted. They have not been overwritten. Download the complete saved project for recovery, or open a project backup. The download uses the complete Studio record and may not include the latest unsaved edits.',
        };
      }
    }
  }
  const legacyIntake = ['setup', 'summary'].includes(main.phase);
  const mainPanel = legacyIntake
    ? 'revision'
    : workspacePanelIds.includes(main.designPanel)
      ? main.designPanel
      : main.design.revision.trim()
        ? 'revision'
        : 'babbage';
  const metadata = extras?.workspace || {
    ...workspaceDefaults(),
    instructorPlan: main.design.instructorPlan || '',
    openQuestions: main.design.feedbackClarifications || '',
  };
  if (!extras && main.babbage.history.length)
    main.babbage.context = assignmentContext({ ...main, workspace: metadata });
  const record = {
    version: 1,
    state: { ...main, phase: 'design', designStep: 2, designPanel: mainPanel },
    workspace: metadata,
    creative: extras?.creative || creativeDefaults(),
  };
  const parsed = readWorkspace({ getItem: () => JSON.stringify(record) });
  parsed.state.experience = 'scenario';
  if (main.saveNotice) parsed.error = main.saveNotice;
  let needsRecovery = false;
  if (snapshotMain !== null) {
    try {
      needsRecovery = storage.getItem(STORAGE_KEY) !== snapshotMain;
    } catch {
      needsRecovery = true;
    }
  }
  if (needsRecovery && !parsed.error)
    parsed.state.saveNotice =
      'Your complete Scenario project was recovered from its saved snapshot. The compatibility copy was not updated. Download a project backup; your next edit will retry saving.';
  return {
    ...parsed,
    needsIntro: main.phase === 'opening',
    designPage: legacyIntake ? 'start' : undefined,
    wrapUp: main.phase === 'closing',
  };
}
export function saveScenarioStudio(state, storage = window.localStorage) {
  const { workspace, creative, experience, saveNotice, ...main } = state;
  main.design = {
    ...state.design,
    instructorPlan: workspace.instructorPlan || '',
    feedbackClarifications: workspace.openQuestions || '',
  };
  main.phase = state.phase;
  main.designStep = 2;
  let savedMain, savedExtras;
  saveState(main, {
    setItem: (_key, value) => {
      savedMain = value;
    },
  });
  if (!savedMain) {
    state.saveNotice = main.saveNotice || 'Scenario progress could not be saved.';
    return false;
  }
  if (
    !saveWorkspace(state, {
      setItem: (_key, value) => {
        savedExtras = value;
      },
    })
  )
    return false;
  let committed = false;
  try {
    const snapshot = JSON.parse(savedExtras);
    snapshot.state = JSON.parse(savedMain);
    snapshot.scenarioSaveVersion = SCENARIO_SAVE_VERSION;
    // This single setItem is the commit point. If the compatibility write fails,
    // every current reader can still restore this complete project generation.
    storage.setItem(SCENARIO_STUDIO_KEY, JSON.stringify(snapshot));
    committed = true;
    storage.setItem(STORAGE_KEY, savedMain);
    state.saveNotice = '';
    return true;
  } catch {
    state.saveNotice = committed
      ? 'Your complete Scenario project was saved, but its compatibility copy could not be updated. Download a project backup. Reopening will recover the complete saved snapshot; your next edit will retry saving.'
      : 'Scenario progress could not be saved. The previous saved project is unchanged. Keep this page open and download a project backup to preserve your latest work.';
    return false;
  }
}
export function resetScenarioStudio(storage = window.localStorage) {
  let previousMain;
  try {
    // Leave the complete snapshot available if clearing either key fails.
    previousMain = storage.getItem(STORAGE_KEY);
    if (!clearState(storage)) return false;
    storage.removeItem(SCENARIO_STUDIO_KEY);
    return true;
  } catch {
    if (typeof previousMain === 'string') {
      try {
        storage.setItem(STORAGE_KEY, previousMain);
      } catch {
        /* The full Studio snapshot still supports recovery when available. */
      }
    }
    return false;
  }
}
