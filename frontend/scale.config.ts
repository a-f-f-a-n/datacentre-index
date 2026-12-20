import {defineConfig} from '@playwright/test'
if(!process.env.DATABASE_URL?.endsWith('/browser_fixture_v1'))throw Error('Use the isolated browser fixture')
export default defineConfig({testMatch:'scale.browser.ts',timeout:120000,use:{
 baseURL:'http://127.0.0.1:5199',launchOptions:{args:['--enable-unsafe-swiftshader']}
},webServer:[
 {command:'..\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --port 8124',cwd:'../backend',url:'http://127.0.0.1:8124/docs'},
 {command:'npm run dev -- --host 127.0.0.1 --port 5199 --strictPort',url:'http://127.0.0.1:5199',env:{API_PORT:'8124'}}
]})
