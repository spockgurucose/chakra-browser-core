/**
 * Chakra Meetings - Native Side Panel Logic
 * Recording controls, SSE progress streaming, transcript/results viewer
 *
 * Adapted from meetings-extension/panel.js for chrome://meetings/ WebUI.
 * All chrome.runtime/chrome.storage calls removed; uses bridge server HTTP/SSE.
 */

const BRIDGE_URL = 'http://localhost:9223';

// State
let currentMeetingId = null;
let recordingTimer = null;
let recordingStartTime = null;
let eventSource = null;

// DOM elements
const el = {
  setupProgress: document.getElementById('setup-progress'),
  setupProgressText: document.getElementById('setup-progress-text'),
  setupProgressBar: document.getElementById('setup-progress-bar'),
  setupModal: document.getElementById('setup-modal'),
  setupChecks: document.getElementById('setup-checks'),
  setupClose: document.getElementById('setup-close'),
  setupRunBtn: document.getElementById('setup-run-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  detectionBanner: document.getElementById('detection-banner'),
  detectionText: document.getElementById('detection-text'),
  detectionRecord: document.getElementById('detection-record'),
  detectionDismiss: document.getElementById('detection-dismiss'),
  recordingSection: document.getElementById('recording-section'),
  recordingTimer: document.getElementById('recording-timer'),
  stopBtn: document.getElementById('stop-btn'),
  idleSection: document.getElementById('idle-section'),
  startBtn: document.getElementById('start-btn'),
  processingSection: document.getElementById('processing-section'),
  progressStage: document.getElementById('progress-stage'),
  progressBar: document.getElementById('progress-bar'),
  progressDetail: document.getElementById('progress-detail'),
  resultsSection: document.getElementById('results-section'),
  resultsMeetingId: document.getElementById('results-meeting-id'),
  summaryText: document.getElementById('summary-text'),
  decisionsCard: document.getElementById('results-decisions'),
  decisionsList: document.getElementById('decisions-list'),
  tasksCard: document.getElementById('results-tasks'),
  tasksList: document.getElementById('tasks-list'),
  followupsCard: document.getElementById('results-followups'),
  followupsList: document.getElementById('followups-list'),
  participantsCard: document.getElementById('results-participants'),
  participantsText: document.getElementById('participants-text'),
  transcriptContent: document.getElementById('transcript-content'),
  copyBtn: document.getElementById('copy-btn'),
  exportBtn: document.getElementById('export-btn'),
  backBtn: document.getElementById('back-btn'),
  historySection: document.getElementById('history-section'),
  meetingsList: document.getElementById('meetings-list'),
  permissionBanner: document.getElementById('permission-banner'),
  permissionSettingsBtn: document.getElementById('permission-settings-btn'),
  permissionDismissBtn: document.getElementById('permission-dismiss-btn')
};

// --- API helpers ---

async function apiFetch(path, options = {}) {
  try {
    const resp = await fetch(`${BRIDGE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers }
    });
    return resp.json();
  } catch (err) {
    console.error(`API error (${path}):`, err);
    return { error: err.message };
  }
}

// --- UI State Management ---

function showSection(section) {
  el.idleSection.style.display = 'none';
  el.recordingSection.style.display = 'none';
  el.processingSection.style.display = 'none';
  el.resultsSection.style.display = 'none';
  el.historySection.style.display = section === 'idle' || section === 'results' ? 'block' : 'none';

  switch (section) {
    case 'idle':
      el.idleSection.style.display = 'block';
      break;
    case 'recording':
      el.recordingSection.style.display = 'block';
      break;
    case 'processing':
      el.processingSection.style.display = 'block';
      break;
    case 'results':
      el.resultsSection.style.display = 'block';
      break;
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDate(isoString) {
  const d = new Date(isoString);
  const month = d.toLocaleString('default', { month: 'short' });
  const day = d.getDate();
  const time = d.toLocaleTimeString('default', { hour: '2-digit', minute: '2-digit' });
  return `${month} ${day}, ${time}`;
}

function formatDuration(seconds) {
  if (!seconds) return '';
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

// --- Permission Check ---

async function checkPermissionAndStart(platform, url) {
  el.startBtn.disabled = true;
  el.startBtn.textContent = 'Checking permissions...';

  const permCheck = await apiFetch('/meeting/check-permission');

  el.startBtn.disabled = false;
  el.startBtn.textContent = 'Start Recording';

  if (permCheck.granted) {
    return startRecording(platform, url);
  }

  showPermissionBanner();
}

function showPermissionBanner() {
  el.permissionBanner.style.display = 'flex';
}

function hidePermissionBanner() {
  el.permissionBanner.style.display = 'none';
}

async function openScreenRecordingSettings() {
  try {
    await fetch(`${BRIDGE_URL}/meeting/open-settings`, { method: 'POST' });
  } catch {
    alert('Open System Settings > Privacy & Security > Screen & System Audio Recording, then add "Chakra Browser Development".');
  }
}

// --- Recording ---

async function startRecording(platform, url) {
  const result = await apiFetch('/meeting/start', {
    method: 'POST',
    body: JSON.stringify({ platform: platform || 'manual', url: url || '' })
  });

  if (result.error) {
    if (result.code === 'PERMISSION_DENIED') {
      showPermissionBanner();
      return;
    }
    alert(`Failed to start recording: ${result.error}`);
    return;
  }

  hidePermissionBanner();
  currentMeetingId = result.meetingId;
  recordingStartTime = Date.now();
  showSection('recording');
  el.detectionBanner.style.display = 'none';

  // Start timer
  recordingTimer = setInterval(() => {
    const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
    el.recordingTimer.textContent = formatTime(elapsed);
  }, 1000);
}

async function stopRecording() {
  clearInterval(recordingTimer);
  recordingTimer = null;

  const result = await apiFetch('/meeting/stop', { method: 'POST', body: '{}' });

  if (result.error) {
    alert(`Failed to stop recording: ${result.error}`);
    showSection('idle');
    return;
  }

  currentMeetingId = result.meetingId;
  showSection('processing');
  el.progressStage.textContent = 'Finalizing audio...';
  el.progressBar.style.width = '5%';
  el.progressDetail.textContent = '';

  // Connect to SSE stream for progress
  connectSSE(result.meetingId);
}

// --- SSE Streaming ---

function connectSSE(meetingId) {
  if (eventSource) {
    eventSource.close();
  }

  eventSource = new EventSource(`${BRIDGE_URL}/meeting/stream/${meetingId}`);

  eventSource.addEventListener('connected', (e) => {
    const data = JSON.parse(e.data);
    if (data.status === 'complete') {
      eventSource.close();
      loadResults(meetingId);
    }
  });

  eventSource.addEventListener('status', (e) => {
    const data = JSON.parse(e.data);
    switch (data.stage) {
      case 'finalizing_audio':
        el.progressStage.textContent = 'Finalizing audio...';
        el.progressBar.style.width = '5%';
        break;
      case 'transcribing':
        el.progressStage.textContent = 'Transcribing...';
        el.progressBar.style.width = '10%';
        break;
      case 'analyzing':
        el.progressStage.textContent = 'Analyzing with Claude...';
        el.progressBar.style.width = '70%';
        break;
    }
  });

  eventSource.addEventListener('transcription_progress', (e) => {
    const data = JSON.parse(e.data);
    el.progressStage.textContent = `Transcribing... ${data.percent}%`;
    el.progressBar.style.width = `${10 + data.percent * 0.6}%`; // 10-70% range
  });

  eventSource.addEventListener('transcription_complete', (e) => {
    const data = JSON.parse(e.data);
    el.progressStage.textContent = 'Transcription complete. Analyzing...';
    el.progressBar.style.width = '70%';
    if (data.text) {
      el.progressDetail.textContent = data.text;
    }
  });

  eventSource.addEventListener('analysis_progress', (e) => {
    const data = JSON.parse(e.data);
    el.progressStage.textContent = 'Analyzing with Claude...';
    el.progressBar.style.width = `${70 + Math.min(25, (data.partial?.length || 0) / 50)}%`;
    el.progressDetail.textContent = data.partial || '';
  });

  eventSource.addEventListener('analysis_complete', (e) => {
    const data = JSON.parse(e.data);
    el.progressBar.style.width = '100%';
    eventSource.close();
    eventSource = null;
    displayResults(meetingId, data);
    refreshMeetingsList();
  });

  eventSource.addEventListener('error', (e) => {
    if (e.data) {
      const data = JSON.parse(e.data);
      el.progressStage.textContent = `Error: ${data.message}`;
      el.progressBar.style.background = 'var(--danger)';
    }
  });

  eventSource.onerror = () => {
    // SSE connection lost - try to fetch status
    setTimeout(async () => {
      const status = await apiFetch('/meeting/status');
      const entry = status.meetings?.find(m => m.meetingId === meetingId);
      if (entry?.status === 'complete') {
        eventSource?.close();
        loadResults(meetingId);
      }
    }, 2000);
  };
}

// --- Results Display ---

async function loadResults(meetingId) {
  const intel = await apiFetch(`/meeting/intelligence/${meetingId}`);
  if (intel.error) {
    el.progressStage.textContent = 'Results loading...';
    return;
  }
  displayResults(meetingId, intel);
}

function displayResults(meetingId, data) {
  currentMeetingId = meetingId;
  showSection('results');

  el.resultsMeetingId.textContent = meetingId;

  // Summary
  el.summaryText.textContent = data.summary || 'No summary available.';

  // Decisions
  if (data.decisions?.length) {
    el.decisionsCard.style.display = 'block';
    el.decisionsList.innerHTML = data.decisions.map(d => `<li>${escapeHtml(d)}</li>`).join('');
  } else {
    el.decisionsCard.style.display = 'none';
  }

  // Tasks
  if (data.tasks?.length) {
    el.tasksCard.style.display = 'block';
    el.tasksList.innerHTML = data.tasks.map(t => {
      if (typeof t === 'string') return `<li>${escapeHtml(t)}</li>`;
      const who = t.who ? `<strong>${escapeHtml(t.who)}</strong>: ` : '';
      const deadline = t.deadline ? ` <em>(${escapeHtml(t.deadline)})</em>` : '';
      return `<li>${who}${escapeHtml(t.what || '')}${deadline}</li>`;
    }).join('');
  } else {
    el.tasksCard.style.display = 'none';
  }

  // Follow-ups
  if (data.followUps?.length) {
    el.followupsCard.style.display = 'block';
    el.followupsList.innerHTML = data.followUps.map(f => `<li>${escapeHtml(f)}</li>`).join('');
  } else {
    el.followupsCard.style.display = 'none';
  }

  // Participants
  if (data.participants?.length) {
    el.participantsCard.style.display = 'block';
    el.participantsText.textContent = data.participants.join(', ');
  } else {
    el.participantsCard.style.display = 'none';
  }

  // Load transcript
  loadTranscript(meetingId);
}

async function loadTranscript(meetingId) {
  const transcript = await apiFetch(`/meeting/transcript/${meetingId}`);
  if (transcript.error) {
    el.transcriptContent.textContent = 'Transcript not available.';
    return;
  }

  if (transcript.segments?.length) {
    el.transcriptContent.innerHTML = transcript.segments.map(s => {
      const time = formatTimestamp(s.start || s.t0 || 0);
      return `<div><span style="color: var(--accent)">[${time}]</span> ${escapeHtml(s.text || '')}</div>`;
    }).join('');
  } else if (transcript.text) {
    el.transcriptContent.textContent = transcript.text;
  } else {
    el.transcriptContent.textContent = JSON.stringify(transcript, null, 2);
  }
}

function formatTimestamp(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// --- Copy & Export ---

function copyResults() {
  const text = buildResultsText();
  navigator.clipboard.writeText(text).then(() => {
    el.copyBtn.textContent = 'Copied!';
    setTimeout(() => { el.copyBtn.textContent = 'Copy'; }, 1500);
  });
}

function exportMarkdown() {
  const text = buildResultsText();
  const blob = new Blob([text], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentMeetingId || 'meeting'}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

function buildResultsText() {
  let text = `# ${currentMeetingId || 'Meeting Notes'}\n\n`;

  const summary = el.summaryText.textContent;
  if (summary) text += `## Summary\n${summary}\n\n`;

  if (el.decisionsCard.style.display !== 'none') {
    text += `## Key Decisions\n`;
    el.decisionsList.querySelectorAll('li').forEach(li => {
      text += `- ${li.textContent}\n`;
    });
    text += '\n';
  }

  if (el.tasksCard.style.display !== 'none') {
    text += `## Action Items\n`;
    el.tasksList.querySelectorAll('li').forEach(li => {
      text += `- ${li.textContent}\n`;
    });
    text += '\n';
  }

  if (el.followupsCard.style.display !== 'none') {
    text += `## Follow-ups\n`;
    el.followupsList.querySelectorAll('li').forEach(li => {
      text += `- ${li.textContent}\n`;
    });
    text += '\n';
  }

  if (el.participantsCard.style.display !== 'none') {
    text += `## Participants\n${el.participantsText.textContent}\n\n`;
  }

  return text;
}

// --- Meeting History ---

async function refreshMeetingsList() {
  const status = await apiFetch('/meeting/status');
  const meetings = status.meetings || [];

  if (meetings.length === 0) {
    el.meetingsList.innerHTML = '<p class="empty-state">No recordings yet</p>';
    return;
  }

  el.meetingsList.innerHTML = meetings.map(m => `
    <div class="meeting-item" data-id="${m.meetingId}">
      <div class="meeting-item-info">
        <div class="meeting-item-date">${formatDate(m.startTime)}</div>
        <div class="meeting-item-meta">
          <span>${m.platform || 'Manual'}</span>
          ${m.duration ? `<span>${formatDuration(m.duration)}</span>` : ''}
        </div>
      </div>
      <span class="meeting-item-status status-${m.status}">${m.status}</span>
      <button class="meeting-item-delete" data-id="${m.meetingId}" title="Delete">&times;</button>
    </div>
  `).join('');

  // Click handlers for meeting items
  el.meetingsList.querySelectorAll('.meeting-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('meeting-item-delete')) return;
      const id = item.dataset.id;
      const entry = meetings.find(m => m.meetingId === id);
      if (entry?.status === 'complete') {
        loadResults(id);
      } else if (entry?.status === 'processing') {
        showSection('processing');
        el.progressStage.textContent = 'Processing...';
        connectSSE(id);
      }
    });
  });

  // Delete handlers
  el.meetingsList.querySelectorAll('.meeting-item-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      if (confirm(`Delete recording ${id}?`)) {
        await fetch(`${BRIDGE_URL}/meeting/${id}`, { method: 'DELETE' });
        refreshMeetingsList();
      }
    });
  });
}

// --- Setup Status ---

let setupInProgress = false;

async function checkSetup() {
  const status = await apiFetch('/meeting/setup-status');
  if (status.error) {
    // Bridge server not reachable — nothing to show, will retry on next open
    return status;
  }

  if (!status.ready && !setupInProgress) {
    // Auto-trigger setup on first open
    runAutoSetup();
  }

  return status;
}

async function runAutoSetup() {
  if (setupInProgress) return;
  setupInProgress = true;

  // Show progress UI, hide idle controls
  el.setupProgress.style.display = 'block';
  el.idleSection.style.display = 'none';
  el.startBtn.disabled = true;
  el.setupProgressText.textContent = 'Installing dependencies...';
  el.setupProgressBar.style.width = '5%';

  try {
    const resp = await fetch(`${BRIDGE_URL}/meeting/setup`, { method: 'POST' });

    if (!resp.ok) {
      el.setupProgressText.textContent = 'Setup failed. Click gear icon for details.';
      setupInProgress = false;
      el.startBtn.disabled = false;
      return;
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // Keep incomplete line in buffer

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            handleSetupEvent(data);
          } catch {}
        } else if (line.startsWith('event: ')) {
          // Track event type for next data line
        }
      }
    }
  } catch (err) {
    console.error('Auto-setup error:', err);
    el.setupProgressText.textContent = 'Setup failed. Click gear icon for details.';
  }

  setupInProgress = false;

  // Re-check status after setup
  const finalStatus = await apiFetch('/meeting/setup-status');
  if (finalStatus.ready) {
    el.setupProgress.style.display = 'none';
    el.idleSection.style.display = 'block';
    el.startBtn.disabled = false;
  } else {
    el.setupProgressText.textContent = 'Some dependencies could not be installed.';
    el.startBtn.disabled = false;
    // Show idle section anyway — user can use gear to check details
    setTimeout(() => {
      el.setupProgress.style.display = 'none';
      el.idleSection.style.display = 'block';
    }, 3000);
  }
}

function handleSetupEvent(data) {
  if (data.stage) {
    switch (data.stage) {
      case 'starting':
        el.setupProgressBar.style.width = '5%';
        break;
      case 'whisper':
        el.setupProgressBar.style.width = '20%';
        break;
      case 'model':
        el.setupProgressBar.style.width = '40%';
        break;
      case 'audio':
        el.setupProgressBar.style.width = '75%';
        break;
      case 'complete':
        el.setupProgressBar.style.width = '100%';
        break;
    }
    if (data.message) {
      el.setupProgressText.textContent = data.message;
    }
  } else if (data.message) {
    el.setupProgressText.textContent = data.message;
  }
  if (data.success !== undefined) {
    el.setupProgressBar.style.width = '100%';
    el.setupProgressText.textContent = data.success ? 'Setup complete!' : 'Setup finished with issues.';
  }
}

async function showSetupModal() {
  const status = await apiFetch('/meeting/setup-status');
  const checks = status.checks || {};

  const checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  const xIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  el.setupChecks.innerHTML = [
    { label: 'chakra-audio CLI', ok: checks.chakraAudio },
    { label: 'Screen Recording permission', ok: checks.screenRecording },
    { label: 'whisper.cpp', ok: checks.whisperCli },
    { label: 'Whisper model', ok: checks.whisperModel },
    { label: 'Recordings directory', ok: checks.recordingsDir },
    { label: 'OpenRouter API key', ok: checks.openrouterKey }
  ].map(c => `
    <div class="setup-check">
      <span class="setup-check-icon ${c.ok ? 'ok' : 'fail'}">${c.ok ? checkIcon : xIcon}</span>
      <span>${c.label}</span>
    </div>
  `).join('');

  // Show/hide install button based on readiness
  el.setupRunBtn.style.display = status.ready ? 'none' : 'inline-block';

  el.setupModal.style.display = 'flex';
}

// --- Meeting Detection ---
// In native WebUI mode, meeting detection comes from polling the bridge server
// instead of chrome.runtime messages from a content script.

let detectionPollTimer = null;

async function pollForDetectedMeeting() {
  try {
    const status = await apiFetch('/meeting/status');
    if (status.detectedMeeting && !status.recording) {
      const detected = status.detectedMeeting;
      showDetection(detected.platform, detected.url);
    }
  } catch (e) {
    // Ignore polling errors
  }
}

function showDetection(platform, url) {
  const names = {
    'google-meet': 'Google Meet',
    'zoom': 'Zoom',
    'teams': 'Microsoft Teams',
    'skype': 'Skype'
  };
  el.detectionText.textContent = `${names[platform] || platform} meeting detected`;
  el.detectionBanner.style.display = 'flex';

  el.detectionRecord.onclick = () => checkPermissionAndStart(platform, url);
  el.detectionDismiss.onclick = () => {
    el.detectionBanner.style.display = 'none';
  };
}

// --- Event Listeners ---

el.startBtn.addEventListener('click', () => checkPermissionAndStart());
el.stopBtn.addEventListener('click', () => stopRecording());
el.copyBtn.addEventListener('click', copyResults);
el.exportBtn.addEventListener('click', exportMarkdown);
el.backBtn.addEventListener('click', () => {
  showSection('idle');
  refreshMeetingsList();
});
el.settingsBtn.addEventListener('click', showSetupModal);
el.setupRunBtn.addEventListener('click', () => {
  el.setupModal.style.display = 'none';
  runAutoSetup();
});
el.setupClose.addEventListener('click', () => {
  el.setupModal.style.display = 'none';
});
el.permissionSettingsBtn.addEventListener('click', openScreenRecordingSettings);
el.permissionDismissBtn.addEventListener('click', hidePermissionBanner);

// --- Initialization ---

async function init() {
  // Check setup status
  await checkSetup();

  // Check current recording state
  const status = await apiFetch('/meeting/status');
  if (status.recording) {
    currentMeetingId = status.meetingId;
    recordingStartTime = Date.now() - (status.elapsed * 1000);
    showSection('recording');
    recordingTimer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
      el.recordingTimer.textContent = formatTime(elapsed);
    }, 1000);
  } else {
    showSection('idle');
  }

  // Load meeting history
  refreshMeetingsList();

  // Start polling for meeting detection (every 10s)
  detectionPollTimer = setInterval(pollForDetectedMeeting, 10000);
}

init();
