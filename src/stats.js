// PromptSlim — Stats (chrome.storage.local)
// Single storage key: 'promptslim_logs'

var PromptSlim = PromptSlim || {};

(function () {
  var STORAGE_KEY = 'promptslim_logs';

  function getLogs() {
    return new Promise(function (resolve) {
      chrome.storage.local.get(STORAGE_KEY, function (data) {
        resolve(data[STORAGE_KEY] || []);
      });
    });
  }

  function saveLogs(logs) {
    var obj = {};
    obj[STORAGE_KEY] = logs;
    return new Promise(function (resolve) {
      chrome.storage.local.set(obj, resolve);
    });
  }

  function savePromptLog(raw_tokens, compressed_tokens, accepted) {
    var tokens_saved = Math.max(0, raw_tokens - compressed_tokens);
    var entry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      domain: 'claude.ai',
      raw_tokens: raw_tokens,
      compressed_tokens: compressed_tokens,
      tokens_saved: tokens_saved,
      accepted: accepted,
      cost_saved_usd: PromptSlim.costFromTokens(tokens_saved),
    };
    return getLogs().then(function (logs) {
      logs.push(entry);
      return saveLogs(logs);
    });
  }

  function getTodayStats() {
    var todayStr = new Date().toISOString().slice(0, 10);
    return getLogs().then(function (logs) {
      var todayLogs = logs.filter(function (e) {
        return e.timestamp.slice(0, 10) === todayStr;
      });
      return summarize(todayLogs);
    });
  }

  function getAllTimeStats() {
    return getLogs().then(function (logs) {
      return summarize(logs);
    });
  }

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

  function clearStats() {
    return new Promise(function (resolve) {
      chrome.storage.local.remove(STORAGE_KEY, resolve);
    });
  }

  PromptSlim.savePromptLog = savePromptLog;
  PromptSlim.getTodayStats = getTodayStats;
  PromptSlim.getAllTimeStats = getAllTimeStats;
  PromptSlim.clearStats = clearStats;
})();
