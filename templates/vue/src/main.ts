import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { i18n } from './i18n'
import { router } from './router'
import './motion.css'
// @bodyshell:if styles
import './surfaceEffects.css'
// @bodyshell:end
// @bodyshell:if agents
import './styles/frost.css'
// @bodyshell:end

createApp(App).use(createPinia()).use(i18n).use(router).mount('#app')
