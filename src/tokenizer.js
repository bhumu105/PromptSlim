// PromptSlim — Token Estimation & Cost Calculation
// No external libraries — uses 1 token ≈ 4 chars approximation

var PromptSlim = PromptSlim || {};

(function () {
  // Claude Sonnet 4.5 input pricing
  var PRICE_PER_MILLION_TOKENS = 3.00;
  var PRICE_PER_TOKEN = PRICE_PER_MILLION_TOKENS / 1_000_000;

  // 1 token ≈ 4 characters for English text
  var CHARS_PER_TOKEN = 4;

  function estimateTokens(text) {
    if (!text || typeof text !== 'string') return 0;
    return Math.ceil(text.length / CHARS_PER_TOKEN);
  }

  function costFromTokens(tokensSaved) {
    if (!tokensSaved || tokensSaved <= 0) return 0;
    return tokensSaved * PRICE_PER_TOKEN;
  }

  PromptSlim.estimateTokens = estimateTokens;
  PromptSlim.costFromTokens = costFromTokens;
})();
