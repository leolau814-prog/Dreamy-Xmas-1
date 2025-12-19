export const COLORS = {
  bg: '#050103',
  pinkDark: '#FF69B4', // Hot Pink
  pinkLight: '#FFB7C5', // Cherry Blossom
  white: '#FFFFFF',
  purple: '#D8BFD8', // Thistle
  accent: '#FF1493',  // Deep Pink
  trunk: '#5D2C46'    // Muted Dark Pink/Magenta (Blends with leaves)
};

export const COUNTS = {
  leaves: 8000, // Increased for denser tiers
  ornaments: 80, 
  ribbon: 1500,
  trunk: 60, // Segments of the trunk
  branches: 2500 // Segments composing the branches
};

export const PARTICLE_SETTINGS = {
  leaf: {
    base: 0.05,      // Base size of leaves
    variation: 0.05  // Random extra size added (0.15 to 0.30 total)
  },
  ornament: {
    base: 0.25,      // Slightly larger to stand out more
    variation: 0.15
  },
  ribbon: {
    scale: 0.08
  },
  trunk: {
    radius: 0.5,
    heightStep: 14 / 60 // Tree Height / Count
  },
  branch: {
    radius: 0.08, // Thin branches
    segmentLength: 0.4
  }
};

// Use a local file. Users must place 'bgm.mp3' in the public folder.
export const AUDIO_URL = "/bgm.mp3";