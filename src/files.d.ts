// Files the build copies and hands back as an address.
declare module "*.png" { const url: string; export default url; }
declare module "*.wasm" { const url: string; export default url; }
declare module "*.task" { const url: string; export default url; }
declare module "*.tflite" { const url: string; export default url; }
declare module "*.css";
declare module "*/offline.js" { const url: string; export default url; }
declare module "*/vision_loader.js" { const url: string; export default url; }
