export interface OfficeFontOption {
  name: string;
  value: string;
  category: 'office' | 'sans' | 'serif' | 'display' | 'handwriting' | 'mono';
  previewText?: string;
  popular?: boolean;
}

export const OFFICE_FONTS: OfficeFontOption[] = [
  // Office Theme & Core
  { name: 'Aptos (Body)', value: "'Aptos', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", category: 'office', popular: true },
  { name: 'Aptos Display', value: "'Aptos Display', -apple-system, 'Segoe UI', sans-serif", category: 'office', popular: true },
  { name: 'Calibri', value: "Calibri, Candara, 'Segoe UI', sans-serif", category: 'office', popular: true },
  { name: 'Calibri Light', value: "'Calibri Light', Calibri, sans-serif", category: 'office' },
  { name: 'Segoe UI', value: "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif", category: 'office', popular: true },
  { name: 'Arial', value: "Arial, Helvetica, sans-serif", category: 'office', popular: true },
  { name: 'Arial Black', value: "'Arial Black', Arial, sans-serif", category: 'office' },
  { name: 'Times New Roman', value: "'Times New Roman', Times, serif", category: 'office', popular: true },
  { name: 'Georgia', value: "Georgia, serif", category: 'office', popular: true },
  { name: 'Garamond', value: "Garamond, Baskerville, serif", category: 'office', popular: true },
  { name: 'Palatino Linotype', value: "'Palatino Linotype', Palatino, serif", category: 'office' },
  { name: 'Trebuchet MS', value: "'Trebuchet MS', 'Lucida Sans Unicode', sans-serif", category: 'office' },
  { name: 'Verdana', value: "Verdana, Geneva, sans-serif", category: 'office', popular: true },
  { name: 'Tahoma', value: "Tahoma, Verdana, sans-serif", category: 'office' },
  { name: 'Century Gothic', value: "'Century Gothic', AppleGothic, sans-serif", category: 'office' },
  { name: 'Baskerville', value: "Baskerville, 'Baskerville Old Face', serif", category: 'office' },

  // Modern Sans-Serif
  { name: 'Inter', value: "'Inter', sans-serif", category: 'sans', popular: true },
  { name: 'Roboto', value: "'Roboto', sans-serif", category: 'sans', popular: true },
  { name: 'Outfit', value: "'Outfit', sans-serif", category: 'sans', popular: true },
  { name: 'Poppins', value: "'Poppins', sans-serif", category: 'sans', popular: true },
  { name: 'Montserrat', value: "'Montserrat', sans-serif", category: 'sans', popular: true },
  { name: 'Open Sans', value: "'Open Sans', sans-serif", category: 'sans' },
  { name: 'Lato', value: "'Lato', sans-serif", category: 'sans' },
  { name: 'Nunito', value: "'Nunito', sans-serif", category: 'sans' },
  { name: 'Raleway', value: "'Raleway', sans-serif", category: 'sans' },
  { name: 'Work Sans', value: "'Work Sans', sans-serif", category: 'sans' },
  { name: 'DM Sans', value: "'DM Sans', sans-serif", category: 'sans' },
  { name: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif", category: 'sans' },
  { name: 'Rubik', value: "'Rubik', sans-serif", category: 'sans' },
  { name: 'Ubuntu', value: "'Ubuntu', sans-serif", category: 'sans' },
  { name: 'Quicksand', value: "'Quicksand', sans-serif", category: 'sans' },
  { name: 'Oswald', value: "'Oswald', sans-serif", category: 'sans' },
  { name: 'Fira Sans', value: "'Fira Sans', sans-serif", category: 'sans' },

  // Elegant Serif
  { name: 'Playfair Display', value: "'Playfair Display', serif", category: 'serif', popular: true },
  { name: 'Merriweather', value: "'Merriweather', serif", category: 'serif', popular: true },
  { name: 'Lora', value: "'Lora', serif", category: 'serif', popular: true },
  { name: 'Cinzel', value: "'Cinzel', serif", category: 'serif' },
  { name: 'Bodoni Moda', value: "'Bodoni Moda', serif", category: 'serif' },
  { name: 'EB Garamond', value: "'EB Garamond', serif", category: 'serif' },
  { name: 'Cormorant Garamond', value: "'Cormorant Garamond', serif", category: 'serif' },
  { name: 'Libre Baskerville', value: "'Libre Baskerville', serif", category: 'serif' },
  { name: 'Spectral', value: "'Spectral', serif", category: 'serif' },

  // Script & Handwriting
  { name: 'Pacifico', value: "'Pacifico', cursive", category: 'handwriting', popular: true },
  { name: 'Dancing Script', value: "'Dancing Script', cursive", category: 'handwriting', popular: true },
  { name: 'Caveat', value: "'Caveat', cursive", category: 'handwriting', popular: true },
  { name: 'Great Vibes', value: "'Great Vibes', cursive", category: 'handwriting' },
  { name: 'Lobster', value: "'Lobster', cursive", category: 'handwriting' },
  { name: 'Sacramento', value: "'Sacramento', cursive", category: 'handwriting' },
  { name: 'Shadows Into Light', value: "'Shadows Into Light', cursive", category: 'handwriting' },
  { name: 'Satisfy', value: "'Satisfy', cursive", category: 'handwriting' },
  { name: 'Permanent Marker', value: "'Permanent Marker', cursive", category: 'handwriting' },
  { name: 'Comic Sans MS', value: "'Comic Sans MS', cursive, sans-serif", category: 'handwriting' },

  // Display & Bold Headlines
  { name: 'Bebas Neue', value: "'Bebas Neue', sans-serif", category: 'display', popular: true },
  { name: 'Abril Fatface', value: "'Abril Fatface', serif", category: 'display', popular: true },
  { name: 'Impact', value: "Impact, Haettenschweiler, sans-serif", category: 'display', popular: true },
  { name: 'Righteous', value: "'Righteous', cursive", category: 'display' },
  { name: 'Bungee', value: "'Bungee', cursive", category: 'display' },

  // Monospace & Code
  { name: 'Consolas', value: "Consolas, 'Liberation Mono', monospace", category: 'mono', popular: true },
  { name: 'JetBrains Mono', value: "'JetBrains Mono', monospace", category: 'mono', popular: true },
  { name: 'Fira Code', value: "'Fira Code', monospace", category: 'mono', popular: true },
  { name: 'Source Code Pro', value: "'Source Code Pro', monospace", category: 'mono' },
  { name: 'Courier New', value: "'Courier New', Courier, monospace", category: 'mono' }
];

export const FONT_SIZES_CATALOG = [
  8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48, 54, 60, 66, 72, 80, 96
];
