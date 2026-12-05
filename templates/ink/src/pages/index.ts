// The pages of the navigation pane, in order: the digits 1 to 9 open them by this order.

import type { ComponentType, ReactNode } from 'react';
import type { MessageKey } from '../i18n/index.js';
import { AboutPage } from './about.js';
// @bodyshell:if agents
import { AgentSession } from '../agent/session.js';
import { AgentPage } from './agent.js';
// @bodyshell:end
import { AppearancePage } from './appearance.js';
// @bodyshell:if gallery
import { ComponentsPage } from './components.js';
// @bodyshell:end
import { HomePage } from './home.js';

export interface PageDef {
  id: string;
  title: MessageKey;
  Component: ComponentType;
  /** The page takes the whole content area and scrolls what it needs to itself (no margin, no shared scrolling). */
  fill?: boolean;
  /** A provider the shell keeps around every page, for state that must outlive the page's visits. */
  keep?: ComponentType<{ children?: ReactNode }>;
}

export const PAGES: readonly PageDef[] = [
  { id: 'home', title: 'page.home', Component: HomePage },
  // @bodyshell:if agents
  { id: 'agent', title: 'page.agent', Component: AgentPage, fill: true, keep: AgentSession },
  // @bodyshell:end
  // @bodyshell:if gallery
  { id: 'components', title: 'page.components', Component: ComponentsPage },
  // @bodyshell:end
  { id: 'appearance', title: 'page.appearance', Component: AppearancePage },
  { id: 'about', title: 'page.about', Component: AboutPage },
];
