// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pipelineInstance: any = null;
let loadingPromise: Promise<void> | null = null;

const MODEL_NAME = "Xenova/all-MiniLM-L6-v2";

async function loadPipeline(): Promise<void> {
  if (pipelineInstance) return;
  if (loadingPromise) {
    await loadingPromise;
    return;
  }

  loadingPromise = (async () => {
    console.log(`[embedder] Loading model ${MODEL_NAME}...`);
    const start = Date.now();
    const { pipeline } = await import("@huggingface/transformers");
    pipelineInstance = await pipeline("feature-extraction", MODEL_NAME, {
      dtype: "q8",
    });
    console.log(`[embedder] Model loaded in ${Date.now() - start}ms`);
  })();

  await loadingPromise;
}

export async function getEmbeddingPipeline() {
  await loadPipeline();
  return pipelineInstance;
}

export async function embedText(text: string): Promise<Float32Array> {
  const pipe = await getEmbeddingPipeline();
  const output = await pipe(text, { pooling: "mean", normalize: true });
  // output.data is a Float32Array
  return new Float32Array(output.data);
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  // Both vectors are L2-normalized, so dot product = cosine similarity
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

export function vectorToBuffer(v: Float32Array): Uint8Array<ArrayBuffer> {
  // Copy into a fresh ArrayBuffer to ensure proper type for Prisma Bytes
  const buf = new ArrayBuffer(v.byteLength);
  new Uint8Array(buf).set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
  return new Uint8Array(buf);
}

export function bufferToVector(b: Buffer): Float32Array {
  // Copy to ensure 4-byte alignment
  const aligned = new ArrayBuffer(b.length);
  const view = new Uint8Array(aligned);
  view.set(b);
  return new Float32Array(aligned);
}
