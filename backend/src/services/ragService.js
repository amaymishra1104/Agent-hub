const { Chunk } = require('../config/db');

class RagService {
  /**
   * Splits a document text into overlapping chunks and stores them.
   * Generates vectors if an OpenAI key is configured.
   */
  async chunkAndIndexDocument({ projectId, fileId, textContent, openAiKey = null }) {
    const apiKey = openAiKey || process.env.OPENAI_API_KEY;
    const chunkSize = 800;
    const overlapSize = 100;
    const chunks = [];

    // Simple sliding window chunker
    let start = 0;
    while (start < textContent.length) {
      const chunkText = textContent.slice(start, start + chunkSize);
      chunks.push(chunkText);
      start += chunkSize - overlapSize;
    }

    console.log(`RAG Service: Chunker split file ${fileId} into ${chunks.length} chunks.`);

    for (let i = 0; i < chunks.length; i++) {
      const text = chunks[i];
      let embedding = [];

      if (apiKey) {
        try {
          embedding = await this.generateOpenAiEmbedding(text, apiKey);
        } catch (err) {
          console.error(`RAG Service: Embedding generation failed for chunk ${i}:`, err.message);
        }
      }

      await Chunk.create({
        project_id: projectId,
        file_id: fileId,
        text,
        embedding
      });
    }

    console.log(`RAG Service: Finished indexing document ${fileId}.`);
  }

  /**
   * Generates a 1536-dim vector embedding using OpenAI API
   */
  async generateOpenAiEmbedding(text, apiKey) {
    const response = await global.fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        input: text,
        model: 'text-embedding-3-small'
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI Embeddings error: ${errText}`);
    }

    const data = await response.json();
    return data.data[0].embedding;
  }

  /**
   * Retrieves relevant chunks based on query similarity.
   */
  async retrieveContext(projectId, queryText, openAiKey = null) {
    const apiKey = openAiKey || process.env.OPENAI_API_KEY;
    if (!queryText || queryText.trim() === '') return '';

    // Fetch all document chunks indexed for the project
    const allChunks = await Chunk.find({ project_id: projectId });
    if (!allChunks || allChunks.length === 0) return '';

    let rankedChunks = [];

    if (apiKey && allChunks[0].embedding && allChunks[0].embedding.length > 0) {
      try {
        console.log('RAG Service: Performing Vector-based similarity search.');
        const queryVector = await this.generateOpenAiEmbedding(queryText, apiKey);
        
        rankedChunks = allChunks.map(chunk => {
          const similarity = this.cosineSimilarity(queryVector, chunk.embedding);
          return { text: chunk.text, score: similarity };
        });

        // Sort descending by vector similarity
        rankedChunks.sort((a, b) => b.score - a.score);
      } catch (err) {
        console.error('RAG Service: Vector RAG failed, falling back to keyword matching:', err.message);
        rankedChunks = this.keywordSearchFallback(allChunks, queryText);
      }
    } else {
      console.log('RAG Service: Performing keyword-based overlap retrieval (Sandbox Mode).');
      rankedChunks = this.keywordSearchFallback(allChunks, queryText);
    }

    // Retrieve top 3 chunks with score > 0.1
    const topChunks = rankedChunks
      .filter(c => c.score > 0.1)
      .slice(0, 3);

    if (topChunks.length === 0) return '';

    console.log(`RAG Service: Retrieved ${topChunks.length} relevant chunks.`);
    
    let contextStr = '\n--- RAG RETRIEVED KNOWLEDGE CONTEXT ---\n';
    topChunks.forEach((c, idx) => {
      contextStr += `\n[Reference Snippet #${idx + 1} (Relevance Score: ${c.score.toFixed(2)})]:\n${c.text}\n`;
    });
    contextStr += '\n--- END OF RAG KNOWLEDGE CONTEXT ---\n';

    return contextStr;
  }

  /**
   * Standard Vector Cosine Similarity
   */
  cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Fallback text overlap ranking (Jaccard similarity coefficient)
   */
  keywordSearchFallback(allChunks, queryText) {
    const queryTokens = queryText.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
    if (queryTokens.length === 0) return allChunks.map(c => ({ text: c.text, score: 0 }));

    return allChunks.map(chunk => {
      const chunkLower = chunk.text.toLowerCase();
      let matchCount = 0;
      
      queryTokens.forEach(token => {
        if (chunkLower.includes(token)) {
          matchCount++;
        }
      });

      // Jaccard similarity score approximation
      const score = matchCount / queryTokens.length;
      return { text: chunk.text, score };
    });
  }

  /**
   * Clears chunks associated with a file
   */
  async clearFileChunks(fileId) {
    await Chunk.deleteMany({ file_id: fileId });
  }

  /**
   * Clears chunks associated with a project
   */
  async clearProjectChunks(projectId) {
    await Chunk.deleteMany({ project_id: projectId });
  }
}

module.exports = new RagService();
