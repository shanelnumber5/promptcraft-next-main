/** Shared studio rules. IDs are persisted; change labels without renaming IDs. */
export const workspaceStages = [
  ['babbage', 'Explore'],
  ['revision', 'Build'],
  ['reason', 'Review'],
];
export const workspacePanelIds = workspaceStages.map(([id]) => id);

export const aiUseOptions = [
  ['No student AI use', 'No AI: students complete the activity themselves'],
  [
    'Brainstorming or feedback only; students write their own work.',
    'Ideas or feedback: students write their own work',
  ],
  [
    'AI drafting allowed; students verify claims and revise the output.',
    'Drafting allowed: students check and revise AI output',
  ],
  ['Not sure yet', 'Not sure yet: help me decide appropriate limits'],
];

export const MAX_WORKSPACE_TEXT = 6000;
export const MAX_SAVED_ALTERNATIVES = 30;

// These planning fields extend assignment context without discarding answered questions.
// Reuse this list when restoring saves and handling edits to keep both paths aligned.
export const workspacePlanningFields = [
  'aiUseChoice',
  'assignmentTitle',
  'creativeCore',
  'studentContribution',
  'peerInteraction',
  'instructorPlan',
  'openQuestions',
];
