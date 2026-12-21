import { pipeline } from "@huggingface/transformers";
import { loadChunks } from "./chunk.js";

const embed = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");

async function vec(text) {
  const out = await embed(text, { pooling: "mean", normalize: true });
  return Array.from(out.data);
}

function similarity(a, b) {
  return a.reduce((sum, x, i) => sum + x * b[i], 0);
}

// Computed once, the first time retrieve() is called
let chunkVectors = null;

async function getChunkVectors() {
  if (!chunkVectors) {
    const chunks = loadChunks();
    chunkVectors = [];
    for (const chunk of chunks) {
      // Title + text together, so the topic name helps the match
      const v = await vec(`${chunk.title}. ${chunk.text}`);
      chunkVectors.push({ ...chunk, vector: v });
    }
  }
  return chunkVectors;
}

export async function retrieve(question, topK = 2) {
  const prepared = await getChunkVectors();
  const questionVector = await vec(question);

  return prepared
    .map(({ vector, ...chunk }) => ({
      ...chunk,
      score: Number(similarity(questionVector, vector).toFixed(3)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const question = process.argv[2] ?? "Can I send back my tent?";
  console.log("Question:", question);
  for (const c of await retrieve(question)) {
    console.log(`\n[score ${c.score}] ${c.title}\n${c.text}`);
  }
}
