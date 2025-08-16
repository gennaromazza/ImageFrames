/**
 * Tailwind CSS configuration.
 *
 * The content globs ensure that Tailwind picks up all classes used
 * throughout the project. We extend the default theme only when
 * needed; additional customisations should be added by the integrator.
 */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};