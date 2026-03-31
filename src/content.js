// PromptSlim — Content Script (claude.ai)
// Injected via manifest.json, runs at document_idle

var PromptSlim = PromptSlim || {};

(function () {
  // Selectors to try in order — update when Claude.ai changes their DOM
  var SELECTORS = [
    'div[contenteditable="true"].ProseMirror',
    'div[contenteditable="true"]',
    '[data-testid="composer-input"]',
  ];

  var MIN_TOKENS_TO_SUGGEST = 10;
  var editorEl = null;
  var lastCompression = null;

  console.log('[PromptSlim] Content script loaded, watching for editor...');

  // -------------------------------------------
  // Watch for the editor to appear in the DOM
  // -------------------------------------------
  function findEditor() {
    for (var i = 0; i < SELECTORS.length; i++) {
      var el = document.querySelector(SELECTORS[i]);
      if (el) {
        console.log('[PromptSlim] Editor found with selector:', SELECTORS[i]);
        return el;
      }
    }
    return null;
  }

  function attachToEditor(el) {
    if (editorEl === el) return; // already attached
    editorEl = el;

    editorEl.addEventListener('input', onEditorInput);
    onEditorInput(); // run once on attach
  }

  // -------------------------------------------
  // Input handler — runs on every keystroke
  // -------------------------------------------
  function onEditorInput() {
    var text = editorEl.innerText || '';
    if (!text.trim()) {
      PromptSlim.hideTokenCounter();
      PromptSlim.hideSuggestionBar();
      lastCompression = null;
      return;
    }

    var rawTokens = PromptSlim.estimateTokens(text);
    var result = PromptSlim.compress(text);
    var compressedTokens = PromptSlim.estimateTokens(result.compressed);
    var tokensSaved = rawTokens - compressedTokens;
    var costSaved = PromptSlim.costFromTokens(tokensSaved);

    console.log('[PromptSlim] Raw text:', text);
    console.log('[PromptSlim] Compress result:', result);
    console.log('[PromptSlim] Tokens saved:', tokensSaved);

    // Always update the live token counter
    PromptSlim.showTokenCounter(rawTokens);

    if (result.changed && tokensSaved > MIN_TOKENS_TO_SUGGEST) {
      lastCompression = {
        original: result.original,
        compressed: result.compressed,
        rawTokens: rawTokens,
        compressedTokens: compressedTokens,
        tokensSaved: tokensSaved,
        costSaved: costSaved,
      };
      PromptSlim.showSuggestionBar(result.original, result.compressed, tokensSaved, costSaved);
    } else {
      lastCompression = null;
      PromptSlim.hideSuggestionBar();
    }
  }

  // -------------------------------------------
  // Intercept send — log stats
  // -------------------------------------------
  function onSend() {
    var text = editorEl ? (editorEl.innerText || '') : '';
    if (!text.trim()) return;

    var rawTokens = PromptSlim.estimateTokens(text);
    var result = PromptSlim.compress(text);
    var compressedTokens = PromptSlim.estimateTokens(result.compressed);
    var accepted = lastCompression !== null && text === lastCompression.compressed;

    PromptSlim.savePromptLog(rawTokens, compressedTokens, accepted);
    lastCompression = null;
  }

  // Listen for Enter key (send) on the editor
  function attachSendListener(el) {
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        onSend();
      }
    });
  }

  // Watch for send button clicks anywhere in the chat form
  function watchSendButton() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('button[aria-label="Send Message"]') ||
                e.target.closest('button[data-testid="send-button"]');
      if (btn) {
        onSend();
      }
    });
  }

  // -------------------------------------------
  // MutationObserver — wait for editor to mount
  // -------------------------------------------
  function startObserver() {
    // Check if editor already exists
    var existing = findEditor();
    if (existing) {
      attachToEditor(existing);
      attachSendListener(existing);
    }

    var observer = new MutationObserver(function () {
      var el = findEditor();
      if (el && el !== editorEl) {
        attachToEditor(el);
        attachSendListener(el);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  // Kick off
  watchSendButton();
  startObserver();
})();
