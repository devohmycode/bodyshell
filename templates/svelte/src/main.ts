import { mount } from 'svelte'
import App from './App.svelte'
import './styles/theme.css'
import './interactions.css'

mount(App, { target: document.getElementById('app')! })
