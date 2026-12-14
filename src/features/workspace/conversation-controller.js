import { savedFeedbackNotes } from '../design/feedback-conversation.js';
import { assignmentContext } from '../design/babbage-client.js';
import { requestConversationRevision } from './conversation-revision.js';
import { invalidateWorkspaceApproval } from './approval.js';
import { applySuggestedDraft } from './draft.js';
import { MAX_WORKSPACE_TEXT } from './config.js';

// Request ownership stays independent of navigation and the currently mounted UI.
export function createConversationRevisionController({
  getState,
  ai,
  save,
  syncFinalCheck,
  render,
  onApplied = () => {},
  onNotice = () => {},
  requestRevision = requestConversationRevision,
}) {
  let active = null;
  function cancel() {
    const request = active;
    active = null;
    request?.abort();
    if (request && ai.requestController === request) {
      ai.pending = false;
      ai.requestController = null;
    }
  }
  async function revise() {
    const source = getState();
    const notes = savedFeedbackNotes(source);
    if (!notes || ai.pending || active) return;
    const previous = assignmentContext(source);
    const conversation = source.creative.conversation;
    const marker = 'Educator conversation with Maya and Pixel:\n';
    const existing = source.workspace.openQuestions || '';
    const preserved = conversation.appliedNotes
      ? existing.replace(conversation.appliedNotes, '').trim()
      : existing;
    const combined = [preserved, marker + notes].filter(Boolean).join('\n\n');
    if (combined.length > MAX_WORKSPACE_TEXT) {
      onNotice(
        'Your answers are saved. Shorten the project notes in Build before using them for a revision.',
      );
      return;
    }
    source.workspace.openQuestions = combined;
    conversation.appliedNotes = marker + notes;
    invalidateWorkspaceApproval(source, previous);
    syncFinalCheck();
    save();
    const request = new AbortController();
    active = request;
    const basis = assignmentContext(source);
    const isCurrent = () =>
      active === request &&
      ai.requestController === request &&
      source === getState() &&
      !request.signal.aborted;
    Object.assign(ai, {
      pending: true,
      requestController: request,
      stage: 'working',
      intent: 'revise',
      error: '',
    });
    render();
    try {
      const suggestion = await requestRevision(structuredClone(source), notes, {
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(180000)]),
        onProgress(stage) {
          if (isCurrent()) {
            ai.stage = stage;
            render();
          }
        },
      });
      if (!isCurrent()) return;
      if (basis !== assignmentContext(source))
        throw Error(
          'Your draft changed while the edit was prepared. Your answers are saved; review your current activity.',
        );
      applySuggestedDraft(source, suggestion);
      source.creative.review.manualOnly = true;
      source.creative.review.status = source.creative.review.feedback ? 'complete' : 'idle';
      syncFinalCheck();
      onApplied();
      save();
    } catch (error) {
      if (isCurrent()) ai.error = error.message;
    } finally {
      if (active === request) {
        active = null;
        if (ai.requestController === request) {
          ai.pending = false;
          ai.requestController = null;
          if (source === getState()) {
            render();
            onNotice(
              request.signal.aborted
                ? 'Revision cancelled. Your draft and answers are saved.'
                : ai.error ||
                    'Your requested edit is ready in Build. Review it, then open Review for the guide. Another AI reading is optional.',
            );
          }
        }
      }
    }
  }
  return { revise, cancel };
}
