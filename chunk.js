import { readFileSync } from "node:fs";

export function loadChunks(path = "policy.md") {
  const text = readFileSync(path, "utf-8");

  // Split before every line that starts with "## "
  const parts = text.split(/\n(?=## )/);

  // Drop the main title (the part that starts with "# ")
  const sections = parts.filter((p) => p.startsWith("## "));

  return sections.map((section, index) => {
    const [titleLine, ...body] = section.split("\n");
    return {
      id: index + 1,
      title: titleLine.replace("## ", "").trim(),
      text: body.join("\n").trim(),
    };
  });
}

// Run directly to test: node chunk.js
if (import.meta.url === `file://${process.argv[1]}`) {
  const chunks = loadChunks();
  console.log(`Number of chunks: ${chunks.length}`);
  console.log(chunks[0]);
}
