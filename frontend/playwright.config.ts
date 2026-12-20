import {defineConfig} from '@playwright/test'
export default defineConfig({use:{baseURL:'http://127.0.0.1:5198',launchOptions:{args:['--enable-unsafe-swiftshader']}},webServer:[
 {command:'..\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --port 8123',cwd:'../backend',url:'http://127.0.0.1:8123/docs',reuseExistingServer:true,env:{API_PORT:'8123'}},
 {command:'npm run dev -- --host 127.0.0.1 --port 5198',url:'http://127.0.0.1:5198',reuseExistingServer:true,env:{API_PORT:'8123'}}
]})

