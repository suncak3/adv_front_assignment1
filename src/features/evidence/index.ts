/** Public API of the evidence feature. */
export { createEvidenceApi, type EvidenceApi } from './api/evidenceApi';
export { evidenceReducer, addEvidence, removeEvidence, fetchEvidence, type EvidenceDeps, type EvidenceState } from './model/evidenceSlice';
export { EvidencePanelContainer } from './containers/EvidencePanelContainer';
