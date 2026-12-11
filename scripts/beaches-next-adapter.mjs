import path from 'node:path';
import { buildBeachesVideo } from './build-beaches-video.mjs';

/** Run for direct `next build` hosting commands as well as `npm run build`. */
export default {
  name: 'beaches-static-export',
  async onBuildComplete({ projectDir, config }) {
    if (config.output !== 'export') throw Error('The beach player requires the static export.');
    const result = await buildBeachesVideo(path.join(projectDir, 'out'));
    console.log(`Beach video published at /beaches (${result.release}).`);
  },
};
