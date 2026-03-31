// PromptSlim — UI Components
// Injects token counter, suggestion bar, and diff modal into claude.ai

var PromptSlim = PromptSlim || {};

(function () {
  var SELECTORS = [
    'div[contenteditable="true"].ProseMirror',
    'div[contenteditable="true"]',
    '[data-testid="composer-input"]',
  ];
  var CSS_INJECTED = false;

  function findEditor() {
    for (var i = 0; i < SELECTORS.length; i++) {
      var el = document.querySelector(SELECTORS[i]);
      if (el) return el;
    }
    return null;
  }

  // -------------------------------------------
  // Inject styles once
  // -------------------------------------------
  function injectCSS() {
    if (CSS_INJECTED) return;
    CSS_INJECTED = true;

    var style = document.createElement('style');
    style.textContent = '\
      .ps-token-pill {\
        display: inline-block;\
        padding: 2px 10px;\
        margin-top: 6px;\
        font-size: 12px;\
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\
        border-radius: 12px;\
        background: #2a2a2e;\
        color: #a0a0a0;\
        user-select: none;\
        transition: background 0.2s, color 0.2s;\
      }\
      .ps-token-pill--amber {\
        background: #422006;\
        color: #F59E0B;\
      }\
      .ps-token-pill--red {\
        background: #3b0d0d;\
        color: #EF4444;\
      }\
      .ps-suggestion-bar {\
        display: flex;\
        align-items: center;\
        justify-content: space-between;\
        padding: 8px 12px;\
        margin-bottom: 6px;\
        font-size: 13px;\
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\
        background: #1a1a2e;\
        border: 1px solid #2d2d44;\
        border-radius: 8px;\
        color: #c4b5fd;\
      }\
      .ps-suggestion-bar__text {\
        flex: 1;\
      }\
      .ps-suggestion-bar__view {\
        background: none;\
        border: none;\
        color: #a78bfa;\
        cursor: pointer;\
        text-decoration: underline;\
        font-size: 13px;\
        padding: 0;\
        margin-left: 4px;\
      }\
      .ps-suggestion-bar__view:hover {\
        color: #c4b5fd;\
      }\
      .ps-suggestion-bar__close {\
        background: none;\
        border: none;\
        color: #6b7280;\
        cursor: pointer;\
        font-size: 16px;\
        padding: 0 0 0 12px;\
        line-height: 1;\
      }\
      .ps-suggestion-bar__close:hover {\
        color: #a0a0a0;\
      }\
      .ps-overlay {\
        position: fixed;\
        top: 0; left: 0; right: 0; bottom: 0;\
        background: rgba(0,0,0,0.6);\
        display: flex;\
        align-items: center;\
        justify-content: center;\
        z-index: 99999;\
      }\
      .ps-modal {\
        background: #1e1e2e;\
        border: 1px solid #333;\
        border-radius: 12px;\
        padding: 24px;\
        max-width: 640px;\
        width: 90%;\
        max-height: 80vh;\
        overflow-y: auto;\
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\
        color: #e0e0e0;\
      }\
      .ps-modal__title {\
        font-size: 16px;\
        font-weight: 600;\
        margin: 0 0 4px 0;\
      }\
      .ps-modal__counts {\
        font-size: 13px;\
        color: #888;\
        margin-bottom: 16px;\
      }\
      .ps-modal__diff {\
        background: #111;\
        border-radius: 8px;\
        padding: 16px;\
        font-size: 14px;\
        line-height: 1.6;\
        white-space: pre-wrap;\
        word-wrap: break-word;\
        margin-bottom: 20px;\
      }\
      .ps-modal__removed {\
        color: #EF4444;\
        text-decoration: line-through;\
      }\
      .ps-modal__kept {\
        color: #e0e0e0;\
      }\
      .ps-modal__actions {\
        display: flex;\
        justify-content: flex-end;\
        gap: 10px;\
      }\
      .ps-modal__btn {\
        padding: 8px 20px;\
        border-radius: 6px;\
        border: none;\
        font-size: 14px;\
        cursor: pointer;\
        font-weight: 500;\
      }\
      .ps-modal__btn--apply {\
        background: #7c3aed;\
        color: #fff;\
      }\
      .ps-modal__btn--apply:hover {\
        background: #6d28d9;\
      }\
      .ps-modal__btn--dismiss {\
        background: #2a2a2e;\
        color: #a0a0a0;\
      }\
      .ps-modal__btn--dismiss:hover {\
        background: #333;\
      }\
    ';
    document.head.appendChild(style);
  }

  // -------------------------------------------
  // Token Counter Pill
  // -------------------------------------------
  function showTokenCounter(tokenCount) {
    injectCSS();
    var editor = findEditor();
    if (!editor) return;

    var pill = document.getElementById('ps-token-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'ps-token-pill';
      pill.className = 'ps-token-pill';
      editor.parentNode.insertBefore(pill, editor.nextSibling);
    }

    pill.textContent = '~' + tokenCount + ' tokens';

    pill.className = 'ps-token-pill';
    if (tokenCount >= 500) {
      pill.classList.add('ps-token-pill--red');
    } else if (tokenCount >= 200) {
      pill.classList.add('ps-token-pill--amber');
    }
  }

  function hideTokenCounter() {
    var pill = document.getElementById('ps-token-pill');
    if (pill) pill.remove();
  }

  // -------------------------------------------
  // Suggestion Bar
  // -------------------------------------------
  var currentSuggestion = null;

  function showSuggestionBar(original, compressed, tokensSaved, costSaved) {
    injectCSS();
    currentSuggestion = { original: original, compressed: compressed, tokensSaved: tokensSaved, costSaved: costSaved };

    var editor = findEditor();
    if (!editor) return;

    var bar = document.getElementById('ps-suggestion-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ps-suggestion-bar';
      bar.className = 'ps-suggestion-bar';
      editor.parentNode.insertBefore(bar, editor);
    }

    var costStr = costSaved.toFixed(6);
    bar.innerHTML = '';

    var textSpan = document.createElement('span');
    textSpan.className = 'ps-suggestion-bar__text';
    textSpan.textContent = '\u2726 Save ' + tokensSaved + ' tokens (~$' + costStr + ') \u2014 ';

    var viewBtn = document.createElement('button');
    viewBtn.className = 'ps-suggestion-bar__view';
    viewBtn.textContent = 'View suggestion';
    viewBtn.addEventListener('click', function () {
      openDiffModal();
    });

    var closeBtn = document.createElement('button');
    closeBtn.className = 'ps-suggestion-bar__close';
    closeBtn.textContent = '\u2715';
    closeBtn.addEventListener('click', function () {
      hideSuggestionBar();
    });

    textSpan.appendChild(viewBtn);
    bar.appendChild(textSpan);
    bar.appendChild(closeBtn);
  }

  function hideSuggestionBar() {
    var bar = document.getElementById('ps-suggestion-bar');
    if (bar) bar.remove();
    currentSuggestion = null;
  }

  // -------------------------------------------
  // Diff Modal
  // -------------------------------------------
  function openDiffModal() {
    if (!currentSuggestion) return;

    var s = currentSuggestion;
    var rawTokens = PromptSlim.estimateTokens(s.original);
    var compTokens = PromptSlim.estimateTokens(s.compressed);

    showDiffModal(s.original, s.compressed, function onAccept() {
      applyCompression(s.compressed);
      PromptSlim.savePromptLog(rawTokens, compTokens, true);
      hideSuggestionBar();
    }, function onDismiss() {
      // nothing
    });
  }

  function showDiffModal(original, compressed, onAccept, onDismiss) {
    injectCSS();

    // Remove existing modal if any
    var existing = document.getElementById('ps-overlay');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'ps-overlay';
    overlay.className = 'ps-overlay';

    var modal = document.createElement('div');
    modal.className = 'ps-modal';

    var title = document.createElement('h2');
    title.className = 'ps-modal__title';
    title.textContent = 'PromptSlim Suggestion';

    var rawCount = PromptSlim.estimateTokens(original);
    var compCount = PromptSlim.estimateTokens(compressed);

    var counts = document.createElement('div');
    counts.className = 'ps-modal__counts';
    counts.textContent = '~' + rawCount + ' tokens \u2192 ~' + compCount + ' tokens (saving ' + (rawCount - compCount) + ')';

    var diff = document.createElement('div');
    diff.className = 'ps-modal__diff';
    diff.appendChild(buildDiffNodes(original, compressed));

    var actions = document.createElement('div');
    actions.className = 'ps-modal__actions';

    var dismissBtn = document.createElement('button');
    dismissBtn.className = 'ps-modal__btn ps-modal__btn--dismiss';
    dismissBtn.textContent = 'Dismiss';

    var applyBtn = document.createElement('button');
    applyBtn.className = 'ps-modal__btn ps-modal__btn--apply';
    applyBtn.textContent = 'Apply';

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        close();
        if (onDismiss) onDismiss();
      } else if (e.key === 'Enter') {
        close();
        if (onAccept) onAccept();
      }
    }

    dismissBtn.addEventListener('click', function () {
      close();
      if (onDismiss) onDismiss();
    });

    applyBtn.addEventListener('click', function () {
      close();
      if (onAccept) onAccept();
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) {
        close();
        if (onDismiss) onDismiss();
      }
    });

    document.addEventListener('keydown', onKey);

    actions.appendChild(dismissBtn);
    actions.appendChild(applyBtn);
    modal.appendChild(title);
    modal.appendChild(counts);
    modal.appendChild(diff);
    modal.appendChild(actions);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }

  // -------------------------------------------
  // Simple word-level diff
  // -------------------------------------------
  function buildDiffNodes(original, compressed) {
    var frag = document.createDocumentFragment();
    var origWords = original.split(/(\s+)/);
    var compWords = compressed.split(/(\s+)/);

    // Build a set of compressed words for a simple LCS-like approach
    var j = 0;
    for (var i = 0; i < origWords.length; i++) {
      if (j < compWords.length && origWords[i] === compWords[j]) {
        // Kept word
        var kept = document.createElement('span');
        kept.className = 'ps-modal__kept';
        kept.textContent = origWords[i];
        frag.appendChild(kept);
        j++;
      } else {
        // Removed word
        var removed = document.createElement('span');
        removed.className = 'ps-modal__removed';
        removed.textContent = origWords[i];
        frag.appendChild(removed);
      }
    }

    return frag;
  }

  // -------------------------------------------
  // Apply compressed text back to editor
  // -------------------------------------------
  function applyCompression(compressed) {
    var editor = findEditor();
    if (!editor) return;

    // Clear and set new content — trigger input event so Claude.ai picks up the change
    editor.textContent = compressed;
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Expose on namespace
  PromptSlim.showTokenCounter = showTokenCounter;
  PromptSlim.hideTokenCounter = hideTokenCounter;
  PromptSlim.showSuggestionBar = showSuggestionBar;
  PromptSlim.hideSuggestionBar = hideSuggestionBar;
  PromptSlim.showDiffModal = showDiffModal;
})();
