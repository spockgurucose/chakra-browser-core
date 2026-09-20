import './assets/service-worker.ts-31UTY8iK.js';

// Handle requests from the radial hub content script to open/focus browser-native panels.
// Terminal, KG, and Ambient all live in chrome://chakra/#<panel>.
chrome.runtime.onMessage.addListener((message) => {
  if (message.type !== 'ck-open-panel') return;
  const panel = message.panel;
  const url = `chrome://chakra/#${panel}`;

  // Look for an existing chrome://chakra/ tab first.
  chrome.tabs.query({ url: 'chrome://chakra/*' }, (tabs) => {
    if (tabs && tabs.length > 0) {
      const tab = tabs[0];
      chrome.tabs.update(tab.id, { url, active: true });
      if (tab.windowId) chrome.windows.update(tab.windowId, { focused: true });
    } else {
      chrome.tabs.create({ url });
    }
  });
});
