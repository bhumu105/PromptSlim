// PromptSlim — Background Service Worker
// Cannot access PromptSlim namespace — reads chrome.storage.local directly

var STORAGE_KEY = 'promptslim_logs';

// Initialize empty logs on first install
chrome.runtime.onInstalled.addListener(function (details) {
  if (details.reason === 'install') {
    chrome.storage.local.get(STORAGE_KEY, function (data) {
      if (!data[STORAGE_KEY]) {
        var obj = {};
        obj[STORAGE_KEY] = [];
        chrome.storage.local.set(obj);
      }
    });
  }
});

// Handle messages from popup
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.type === 'GET_TODAY_STATS') {
    chrome.storage.local.get(STORAGE_KEY, function (data) {
      var logs = data[STORAGE_KEY] || [];
      var todayStr = new Date().toISOString().slice(0, 10);
      var todayLogs = logs.filter(function (e) {
        return e.timestamp.slice(0, 10) === todayStr;
      });
      sendResponse(summarize(todayLogs));
    });
    return true; // keep message channel open for async response
  }

  if (message.type === 'GET_ALLTIME_STATS') {
    chrome.storage.local.get(STORAGE_KEY, function (data) {
      var logs = data[STORAGE_KEY] || [];
      sendResponse(summarize(logs));
    });
    return true;
  }
});

function summarize(logs) {
  var prompts_sent = logs.length;
  var tokens_saved = 0;
  var cost_saved_usd = 0;
  for (var i = 0; i < logs.length; i++) {
    tokens_saved += logs[i].tokens_saved;
    cost_saved_usd += logs[i].cost_saved_usd;
  }
  return {
    prompts_sent: prompts_sent,
    tokens_saved: tokens_saved,
    cost_saved_usd: cost_saved_usd,
  };
}
