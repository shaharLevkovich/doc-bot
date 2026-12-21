import { loadChunks } from "./chunk.js";

const STOP_WORDS = new Set([
  "a", "an", "the", "i", "me", "my", "we", "you", "your", "can", "do", "does",
  "is", "are", "it", "to", "of", "in", "on", "for", "and", "or", "if", "how",
  "what", "when", "get", "be", "this", "that", "with", "at", "by", "from",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));
}

export function retrieve(question, topK = 2) {
  const chunks = loadChunks();
  const questionWords = new Set(tokenize(question));

  // Precompute the word sets for every chunk
  const prepared = chunks.map((chunk) => ({
    ...chunk,
    textWords: new Set(tokenize(chunk.text)),
    titleWords: new Set(tokenize(chunk.title)),
  }));

  // How many chunks contain each word (in title or text)?
  function idf(word) {
    const count = prepared.filter(
      (c) => c.textWords.has(word) || c.titleWords.has(word)
    ).length;
    if (count === 0) return 0;
    return Math.log(prepared.length / count);
  }

  const scored = prepared.map((chunk) => {
    let score = 0;
    for (const word of questionWords) {
      const weight = idf(word);
      if (chunk.textWords.has(word)) score += weight;
      if (chunk.titleWords.has(word)) score += weight * 2; // title bonus
    }
    const { textWords, titleWords, ...rest } = chunk;
    return { ...rest, score: Number(score.toFixed(2)) };
  });

  return scored
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

// Run directly to test: node retrieve.js "your question"
if (import.meta.url === `file://${process.argv[1]}`) {
  const question = process.argv[2] ?? "Can I return swimwear?";
  console.log("Question:", question);
  for (const c of retrieve(question)) {
    console.log(`\n[score ${c.score}] ${c.title}\n${c.text}`);
  }
}