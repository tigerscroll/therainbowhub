import { buildBeachesVideo } from './build-beaches-video.mjs';
const result = await buildBeachesVideo();
console.log(`Beach video published at /beaches (${result.release}).`);
