import { Config } from '@remotion/cli/config';

// Lossless frames into the encoder: the satin and glass gradients band badly with JPEG frames.
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
