import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#6366f1',      // 主色：紫色
        secondary: '#f472b6',    // 辅色：粉色
        accent: '#fbbf24',        // 强调色：黄色
        success: '#22c55e',       // 成功：绿色
        error: '#ef4444',         // 错误：红色
        background: '#fafafa',     // 背景色
        surface: '#ffffff',        // 卡片背景
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      animation: {
        'bounce-slow': 'bounce 1s ease-in-out 2',
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
export default config
