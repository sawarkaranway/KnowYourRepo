/**
 * Computes the cosine similarity between two vector number arrays.
 * Cosine Similarity = (A . B) / (||A|| * ||B||)
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error(`Vectors must be of the same length (vecA: ${vecA.length}, vecB: ${vecB.length}).`);
  }

  let dotProduct = 0;
  let normASquared = 0;
  let normBSquared = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normASquared += vecA[i] * vecA[i];
    normBSquared += vecB[i] * vecB[i];
  }

  const magnitudeA = Math.sqrt(normASquared);
  const magnitudeB = Math.sqrt(normBSquared);

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0; // Avoid division by zero
  }

  return dotProduct / (magnitudeA * magnitudeB);
}
