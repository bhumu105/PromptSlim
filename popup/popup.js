// PromptSlim — Popup Script

(function () {
  function $(id) { return document.getElementById(id); }

  function formatCost(usd) {
    return '$' + usd.toFixed(6);
  }

  function populateBlock(prefix, stats) {
    $(prefix + '-prompts').textContent = stats.prompts_sent;
    $(prefix + '-tokens').textContent = stats.tokens_saved;
    $(prefix + '-cost').textContent = formatCost(stats.cost_saved_usd);
  }

  function loadStats() {
    chrome.runtime.sendMessage({ type: 'GET_TODAY_STATS' }, function (today) {
      if (today) populateBlock('today', today);
    });
    chrome.runtime.sendMessage({ type: 'GET_ALLTIME_STATS' }, function (all) {
      if (all) populateBlock('all', all);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadStats();

    $('clear-btn').addEventListener('click', function () {
      chrome.storage.local.remove('promptslim_logs', function () {
        loadStats();
      });
    });
  });
})();
