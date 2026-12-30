/** Whether this browser can draw it at all. Asked once. */
let able: boolean | undefined;
export const canDraw = () => able ??= (() => { const gl = document.createElement("canvas").getContext("webgl2"); if (!gl) return false; const ok = !!(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float")); gl.getExtension("WEBGL_lose_context")?.loseContext(); return ok; })();
