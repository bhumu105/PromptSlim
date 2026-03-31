// PromptSlim — Compression Engine (Layers 1-4)
// No ES module exports — exposes PromptSlim.compress() as a global

var PromptSlim = PromptSlim || {};

(function () {
  // -------------------------------------------------------
  // Layer 1 — Filler Openers
  // Strips verbose introductory phrases that add no meaning.
  // -------------------------------------------------------
  const FILLER_OPENERS = [
    /^I was wondering if you could\s*/i,
    /^I'm wondering if you could\s*/i,
    /^I would like you to\s*/i,
    /^I'd like you to\s*/i,
    /^I want you to\s*/i,
    /^I need you to\s*/i,
    /^I was hoping you could\s*/i,
    /^I'm hoping you could\s*/i,
    /^I would really appreciate it if you could\s*/i,
    /^I'd really appreciate it if you could\s*/i,
    /^Could you please help me\s*/i,
    /^Would you be able to\s*/i,
    /^Would it be possible for you to\s*/i,
    /^Would you mind\s*/i,
    /^Do you think you could\s*/i,
    /^Is it possible for you to\s*/i,
    /^I'm trying to figure out how to\s*/i,
    /^I'm trying to\s*/i,
    /^So basically what I need is\s*/i,
    /^So basically,?\s*/i,
    /^Basically,?\s*/i,
    /^So,? I have a question[.:]\s*/i,
    /^Hey,?\s*/i,
    /^Hi,?\s*/i,
    /^Hello,?\s*/i,
    /^Okay so,?\s*/i,
    /^Alright so,?\s*/i,
    /^So,?\s+/i,
  ];

  function stripFillerOpeners(text) {
    let result = text;
    for (const pattern of FILLER_OPENERS) {
      const before = result;
      result = result.replace(pattern, '');
      if (result !== before) {
        // Capitalize the first letter after stripping
        result = capitalizeFirst(result);
        break; // Only strip the first matching opener
      }
    }
    return result;
  }

  // -------------------------------------------------------
  // Layer 2 — Politeness Padding
  // Removes unnecessary courtesy words/phrases mid-sentence.
  // -------------------------------------------------------
  const POLITENESS_PATTERNS = [
    /\bplease\b,?\s*/gi,
    /\bkindly\b,?\s*/gi,
    /\bif you don't mind\b,?\s*/gi,
    /\bif that's okay\b,?\s*/gi,
    /\bif that's alright\b,?\s*/gi,
    /\bif possible\b,?\s*/gi,
    /\bwhen you get a chance\b,?\s*/gi,
    /\bat your earliest convenience\b,?\s*/gi,
    /\bI would appreciate it if\b\s*/gi,
    /\bI'd appreciate it if\b\s*/gi,
    /\bthanks in advance\b[.!]?\s*/gi,
    /\bthank you in advance\b[.!]?\s*/gi,
    /\bthank you\b[.!]?\s*/gi,
    /\bthanks\b[.!]?\s*/gi,
  ];

  function stripPoliteness(text) {
    let result = text;
    for (const pattern of POLITENESS_PATTERNS) {
      result = result.replace(pattern, ' ');
    }
    return collapseWhitespace(result);
  }

  // -------------------------------------------------------
  // Layer 3 — Verbose Intent Signals
  // Rewrites indirect questions/requests to direct commands.
  // -------------------------------------------------------
  const INTENT_REWRITES = [
    { pattern: /^Can you help me (?:to )?(.+?)[\s?]*$/i, replacement: '$1' },
    { pattern: /^Could you help me (?:to )?(.+?)[\s?]*$/i, replacement: '$1' },
    { pattern: /^Can you (?:just )?(.+?)[\s?]*$/i, replacement: '$1' },
    { pattern: /^Could you (?:just )?(.+?)[\s?]*$/i, replacement: '$1' },
    { pattern: /^Will you (?:just )?(.+?)[\s?]*$/i, replacement: '$1' },
    { pattern: /^Would you (?:just )?(.+?)[\s?]*$/i, replacement: '$1' },
    { pattern: /^I want to know (.+?)[\s?]*$/i, replacement: 'Explain $1' },
    { pattern: /^I'd like to know (.+?)[\s?]*$/i, replacement: 'Explain $1' },
    { pattern: /^I need to understand (.+?)[\s?]*$/i, replacement: 'Explain $1' },
    { pattern: /^Tell me about (.+?)[\s?]*$/i, replacement: 'Explain $1' },
    { pattern: /^I have a question about (.+?)[\s?]*$/i, replacement: 'Explain $1' },
    { pattern: /^What is (.+?)[\s?]*$/i, replacement: 'Define $1' },
    { pattern: /^What are (.+?)[\s?]*$/i, replacement: 'Define $1' },
    { pattern: /^How do I (.+?)[\s?]*$/i, replacement: 'Show how to $1' },
    { pattern: /^How can I (.+?)[\s?]*$/i, replacement: 'Show how to $1' },
    { pattern: /^How would I (.+?)[\s?]*$/i, replacement: 'Show how to $1' },
  ];

  function rewriteIntentSignals(text) {
    // Apply to each sentence
    return text.split(/(?<=\.)\s+/).map(function (sentence) {
      for (const rule of INTENT_REWRITES) {
        const match = sentence.match(rule.pattern);
        if (match) {
          let rewritten = sentence.replace(rule.pattern, rule.replacement);
          return capitalizeFirst(rewritten);
        }
      }
      return sentence;
    }).join(' ');
  }

  // -------------------------------------------------------
  // Layer 4 — Empty Qualifiers
  // Strips adjectives that add no specificity to the request.
  // -------------------------------------------------------
  const EMPTY_QUALIFIERS = [
    /\bvery\s+/gi,
    /\breally\s+/gi,
    /\bextremely\s+/gi,
    /\bquite\s+/gi,
    /\bjust\s+/gi,
    /\bsimply\s+/gi,
    /\bactually\s+/gi,
    /\bliterally\s+/gi,
    /\ba detailed\b/gi,
    /\ba comprehensive\b/gi,
    /\ba thorough\b/gi,
    /\bdetailed\b/gi,
    /\bcomprehensive\b/gi,
    /\bthorough\b/gi,
    /\bin-depth\b/gi,
    /\bwell-structured\b/gi,
    /\bnice and\s+/gi,
    /\bgood and\s+/gi,
  ];

  function stripEmptyQualifiers(text) {
    let result = text;
    for (const pattern of EMPTY_QUALIFIERS) {
      result = result.replace(pattern, function (match) {
        // Preserve "a" when stripping "a detailed" etc. → leave nothing
        // since the article was part of the qualifier phrase
        return '';
      });
    }
    return collapseWhitespace(result);
  }

  // -------------------------------------------------------
  // Utilities
  // -------------------------------------------------------
  function capitalizeFirst(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function collapseWhitespace(str) {
    return str.replace(/\s{2,}/g, ' ').trim();
  }

  // -------------------------------------------------------
  // Main compression pipeline
  // -------------------------------------------------------
  function compress(text) {
    if (!text || typeof text !== 'string') return { original: text, compressed: text, changed: false };

    var original = text.trim();
    var result = original;

    // Apply layers in order
    result = stripFillerOpeners(result);
    result = stripPoliteness(result);
    result = rewriteIntentSignals(result);
    result = stripEmptyQualifiers(result);

    // Final cleanup
    result = collapseWhitespace(result);

    return {
      original: original,
      compressed: result,
      changed: original !== result,
    };
  }

  // Expose on the global PromptSlim namespace
  PromptSlim.compress = compress;
})();
