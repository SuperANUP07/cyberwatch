/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Cyber dark palette
        cyber: {
          bg:       '#0a0e1a',
          bg2:      '#0f1525',
          bg3:      '#151d33',
          bg4:      '#1a2440',
          border:   '#1e2d4a',
          border2:  '#263556',
          text:     '#e2e8f8',
          text2:    '#8896b3',
          text3:    '#5a6a8a',
          accent:   '#3b82f6',
          accent2:  '#60a5fa',
        },
        // Severity palette
        severity: {
          critical: '#ef4444',
          high:     '#f97316',
          medium:   '#eab308',
          low:      '#22c55e',
        },
        // India accent
        india: {
          saffron: '#FF9933',
          green:   '#138808',
          blue:    '#000080',
        },
      },
      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        mono:  ['JetBrains Mono', 'Fira Code', 'monospace'],
        cyber: ['Orbitron', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow':    'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ticker':        'ticker 30s linear infinite',
        'glow':          'glow 2s ease-in-out infinite alternate',
        'scan':          'scan 2s linear infinite',
        'fade-in':       'fadeIn 0.3s ease-in-out',
        'slide-up':      'slideUp 0.3s ease-out',
        'slide-in-right':'slideInRight 0.3s ease-out',
      },
      keyframes: {
        ticker: {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        glow: {
          from: { boxShadow: '0 0 5px rgba(59,130,246,0.3)' },
          to:   { boxShadow: '0 0 20px rgba(59,130,246,0.6)' },
        },
        scan: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(20px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
      },
      backgroundImage: {
        'cyber-grid': `
          linear-gradient(rgba(59,130,246,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(59,130,246,0.03) 1px, transparent 1px)
        `,
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      backgroundSize: {
        'cyber-grid': '40px 40px',
      },
      boxShadow: {
        'cyber':         '0 0 20px rgba(59,130,246,0.15)',
        'cyber-lg':      '0 0 40px rgba(59,130,246,0.2)',
        'critical':      '0 0 15px rgba(239,68,68,0.2)',
        'glow-blue':     '0 0 10px rgba(59,130,246,0.4)',
        'inner-cyber':   'inset 0 0 20px rgba(59,130,246,0.05)',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
