/** Palette: ink (text/nav), violet (primary), lime (the "stub" highlight), paper (page). */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#181634',
        violet: { DEFAULT: '#5B3DF5', dark: '#4326D6', soft: '#ECE8FF' },
        lime: '#C8F53C',
        paper: '#F3F4FA',
        coral: '#E5484D',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
