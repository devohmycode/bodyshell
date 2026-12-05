import { createRouter, createWebHashHistory } from 'vue-router'
import type { PageId } from '@/appearance/types'

declare module 'vue-router' {
  interface RouteMeta {
    /** Page id: picks the overlay settings of the page, and its name (message `pages.<id>`). */
    page: PageId
  }
}

// Hash history works in a browser, on a static host and inside the Tauri shell alike.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/components/HomeView.vue'),
      meta: { page: 'home' },
    },
    // @bodyshell:if files
    {
      path: '/files',
      name: 'files',
      component: () => import('@/pages/FilesPage.vue'),
      meta: { page: 'files' },
    },
    // @bodyshell:end
    // @bodyshell:if gallery
    {
      path: '/components',
      name: 'components',
      component: () => import('@/pages/ComponentsPage.vue'),
      meta: { page: 'components' },
    },
    // @bodyshell:end
    {
      path: '/settings/:section?',
      name: 'settings',
      component: () => import('@/pages/SettingsPage.vue'),
      meta: { page: 'settings' },
    },
    // New pages above (create-bodyshell new page).
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
