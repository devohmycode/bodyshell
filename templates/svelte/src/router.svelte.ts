// Pages and addresses. The address lives after the "#" (`#/settings/appearance`), which works in a browser, on
// a static host and inside the Tauri shell alike. To add a page: declare it in ROUTES, give it an id in
// `appearance/types.ts` (PageId) and a name under `pages` in the messages, and link it in `layouts/NavRail.svelte`.

import type { Component } from 'svelte'
import type { PageId } from '@/appearance/types'

export type RouteName = PageId

interface RouteDef {
  name: RouteName
  /** The address: `:param` takes one part of it, `:param?` may be left out. */
  path: string
  load: () => Promise<{ default: Component }>
}

const ROUTES: RouteDef[] = [
  { name: 'home', path: '/', load: () => import('@/pages/HomePage.svelte') },
  // @bodyshell:if gallery
  { name: 'components', path: '/components', load: () => import('@/pages/ComponentsPage.svelte') },
  // @bodyshell:end
  {
    name: 'settings',
    path: '/settings/:section?',
    load: () => import('@/pages/SettingsPage.svelte'),
  },
]

export interface Route {
  name: RouteName
  params: Record<string, string>
  query: Record<string, string>
}

function match(def: RouteDef, path: string): Record<string, string> | null {
  const wanted = def.path.split('/').filter(Boolean)
  const given = path.split('/').filter(Boolean)
  if (given.length > wanted.length) return null
  const params: Record<string, string> = {}
  for (const [index, part] of wanted.entries()) {
    const value = given[index]
    if (part.startsWith(':')) {
      const optional = part.endsWith('?')
      const name = part.slice(1, optional ? -1 : undefined)
      if (value === undefined) {
        if (!optional) return null
        continue
      }
      params[name] = decodeURIComponent(value)
    } else if (part !== value) return null
  }
  return params
}

function parse(hash: string): Route | null {
  const [path = '/', search = ''] = hash.replace(/^#/, '').split('?')
  const query = Object.fromEntries(new URLSearchParams(search))
  for (const def of ROUTES) {
    const params = match(def, path || '/')
    if (params) return { name: def.name, params, query }
  }
  return null
}

/** The address of a page. */
export function href(
  name: RouteName,
  params: Record<string, string> = {},
  query: Record<string, string> = {},
): string {
  const def = ROUTES.find((route) => route.name === name) ?? ROUTES[0]!
  const path = def.path
    .split('/')
    .map((part) => {
      if (!part.startsWith(':')) return part
      const value = params[part.slice(1).replace(/\?$/, '')]
      return value === undefined ? '' : encodeURIComponent(value)
    })
    .filter((part, index) => index === 0 || part !== '')
    .join('/')
  const search = new URLSearchParams(query).toString()
  return `#${path || '/'}${search ? `?${search}` : ''}`
}

const state = $state<{ route: Route }>({
  route: parse(location.hash) ?? { name: 'home', params: {}, query: {} },
})

/** The page on screen and the parts of its address. */
export const router = {
  get route(): Route {
    return state.route
  },
}

function sync() {
  const route = parse(location.hash)
  // An unknown address goes back home.
  if (!route) {
    replace('home')
    return
  }
  state.route = route
}

/** Opens a page; Back comes back to the one before. */
export function navigate(
  name: RouteName,
  params?: Record<string, string>,
  query?: Record<string, string>,
) {
  location.hash = href(name, params, query)
}

/** Changes the address without adding a step to the history (a default section, a tab). */
export function replace(
  name: RouteName,
  params?: Record<string, string>,
  query?: Record<string, string>,
) {
  history.replaceState(history.state, '', href(name, params, query))
  sync()
}

/** The page of a route, loaded on first use. */
export async function loadPage(name: RouteName): Promise<Component> {
  const def = ROUTES.find((route) => route.name === name) ?? ROUTES[0]!
  return (await def.load()).default
}

window.addEventListener('hashchange', sync)
if (!parse(location.hash)) replace('home')
