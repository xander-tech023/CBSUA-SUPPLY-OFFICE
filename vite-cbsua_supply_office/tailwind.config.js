export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{html,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'cbsua-dark': '#084236',
        'cbsua-primary': '#166534',
        'cbsua-light': '#E8F5E9',
        'cbsua-pale': '#F0F7F0',
        'cbsua-gold': '#D4AF37',
        'cbsua-muted': '#6B7280',
        'cbsua-border': '#E5E7EB',
        'cbsua-warning': '#FFFBEB',
        'cbsua-danger': '#FEF2F2',
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
      },
    },
  },
};
