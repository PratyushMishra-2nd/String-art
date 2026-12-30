// Only the parts of MediaPipe that find.ts uses.
type Pic = OffscreenCanvas | ImageBitmap; type Files = { wasmLoaderPath: string; wasmBinaryPath: string }; type Base = { modelAssetPath: string; delegate?: "CPU" | "GPU" };
type Marks = { faceLandmarks: { x: number; y: number; z: number }[][] };
export declare class FaceLandmarker { static createFromOptions(f: Files, o: { baseOptions: Base; runningMode: "IMAGE" | "VIDEO"; numFaces?: number; minFaceDetectionConfidence?: number; minFacePresenceConfidence?: number }): Promise<FaceLandmarker>; detect(p: Pic): Marks; detectForVideo(p: Pic, ms: number): Marks; close(): void }
export declare class ImageSegmenter { static createFromOptions(f: Files, o: { baseOptions: Base; runningMode: "IMAGE"; outputConfidenceMasks: boolean; outputCategoryMask: boolean }): Promise<ImageSegmenter>; segment(p: Pic): { confidenceMasks?: { getAsFloat32Array(): Float32Array }[]; close(): void }; close(): void }
