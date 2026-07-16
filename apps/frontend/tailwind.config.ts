import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Paleta CAP
        nav:     '#09184D',
        accent:  '#7B5BF2',
        title:   '#2F2E2E',
        info:    '#808085',
        bg:      '#EDF2FA',
        card:    '#FFFFFF',
        input:   '#F4F7FC',
        border:  '#D8E2F0',
      },
    },
  },
  plugins: [],
}

export default config
