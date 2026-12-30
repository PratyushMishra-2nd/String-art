import { measure } from "./measure.ts";
onmessage = ({ data: { faces, nails, blood, c } }) => postMessage(measure(faces, (n: number) => nails[n], blood, c));
