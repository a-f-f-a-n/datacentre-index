import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({optimizeDeps:{include:['echarts/core','echarts/components','echarts/renderers','echarts/charts']},plugins:[tailwind()],server:{proxy:{'/api':{target:'http://127.0.0.1:'+(process.env.API_PORT||8000),rewrite:path=>path.slice(4)}}}})

