// Style presets
export const STYLES = {
  MODERN_BLUEPRINT: 'modern-blueprint',
  VINTAGE_PATENT: 'vintage-patent',
};

export const STYLE_CONFIG = {
  [STYLES.MODERN_BLUEPRINT]: {
    label: 'Modern Blueprint',
    bg: '#003366',
    lineColor: '#ffffff',
    gridColor: 'rgba(255,255,255,0.06)',
    majorGridColor: 'rgba(255,255,255,0.15)',
    gridSpacing: 50,
    headerFont: '48px Inter, sans-serif',
    headerText: 'BLUEPRINT DRAWING',
    headerColor: 'rgba(255,255,255,0.5)',
  },
  [STYLES.VINTAGE_PATENT]: {
    label: 'Vintage Patent',
    bg: '#F4ECD8',
    lineColor: '#1a1a1a',
    gridColor: 'rgba(0,0,0,0.04)',
    majorGridColor: 'rgba(0,0,0,0.1)',
    gridSpacing: 50,
    headerFont: '48px Georgia, serif',
    headerText: 'PATENT DRAWING',
    headerColor: 'rgba(60,40,20,0.45)',
  },
};

// Processing defaults — optimized for isolated object → blueprint
export const DEFAULTS = {
  shadows: 0,
  brightness: 0,
  contrast: 30,
  gamma: 1.0,
  blur: 2,
  edgeSensitivity: 90,
  lineThickness: 2.0,
  outputSize: 4000,
  jpegQuality: 0.92,
};

// Status values
export const STATUS = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
};
