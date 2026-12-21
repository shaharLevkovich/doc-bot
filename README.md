# Document Q&A Bot (RAG)

A customer-support bot that answers questions about a store's return policy. It uses retrieval-augmented generation (RAG) with Claude: it finds the sections of the policy closest in meaning to the question, and Claude writes an answer based only on those sections. If the answer isn't in the document, the bot says "I don't know" instead of guessing.

## How It Works

1. **Chunk:** the policy is split into sections, one chunk per section.
2. **Embed:** each chunk is converted into a vector (a list of 384 numbers) that represents its meaning. This is done once and cached.
3. **Retrieve:** when a question arrives, it is converted into a vector too. Each chunk is scored by comparing its vector to the question's vector (cosine similarity), and the 2 highest-scoring chunks are selected.
4. **Ground:** the selected chunks are sent to Claude with the question, with instructions to answer only from them.
5. **Cite:** the answer is returned together with the names of the sections it came from.

If the chunks don't contain the answer, Claude replies "I don't know based on the policy."

## Keyword Search vs. Embeddings

I first built retrieval with keyword matching (weighted by word rarity, IDF), then upgraded to embeddings after testing showed where it failed.

| Question | Keyword search | Embeddings |
|---|---|---|
| "Can I return swimwear?" | Correct | Correct |
| "Can I send back my tent?" | "I don't know" (retrieval missed the right section) | Correct answer |
| "Do you ship returns abroad?" | "I don't know" (correct, not in the policy) | "I don't know" (correct) |

**Why keyword search failed on the tent question:** the policy says "tents" and "returned", while the question says "tent" and "send back". Keyword search needs exact words, but embeddings match meaning.

## How to Run

Requires Node.js 22 or newer and an Anthropic API key (console.anthropic.com).

```bash
git clone https://github.com/shaharLevkovich/doc-bot
cd doc-bot
npm install
export ANTHROPIC_API_KEY="your-key-here"
node bot.js "Can I send back my tent?"
```

The first run downloads a small embeddings model (about 25 to 90 MB) and caches it on your machine. Later runs are faster. No second API key is needed, because embeddings run locally.

## What I Learned

- **Chunking:** splitting the document into small sections makes retrieval cheaper, faster and more accurate, and lets the bot cite exactly which section an answer came from.
- **Embeddings match meaning, not words:** a question and a section can share no keywords and still score high if they mean the same thing. This fixed the tent question, which keyword search missed. Embeddings also made stop-word lists unnecessary.
- **Grounding:** instructing the model to answer only from the retrieved text, and to say "I don't know" otherwise, prevents invented answers. The sources line shows whether a wrong answer came from retrieval or from the model.
- **Measure, then upgrade:** I built the simple version first, tested it, saw where it failed, and only then upgraded.
- **Don't assume response shape:** `response.content[0]` broke when the model returned a thinking block first, so the code now looks for the block of type `text`.
