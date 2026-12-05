// The pages of the navigation pane, in order: the digits 1 to 9 open them by this order.

import type { ReactNode } from 'react';
import type { MessageKey } from '../i18n/index.ts';
import { AboutPage } from './about.tsx';
// @bodyshell:if agents
import { AgentSession } from '../agent/session.tsx';
import { AgentPage } from './agent.tsx';
// @bodyshell:end
import { AppearancePage } from './appearance.tsx';
// @bodyshell:if gallery
import { ComponentsPage } from './components.tsx';
// @bodyshell:end
import { HomePage } from './home.tsx';

export interface PageDef {
  id: string;
  title: MessageKey;
  Component: () => ReactNode;
  /** The page takes the whole content area and scrolls what it needs to itself (no margin, no shared scrolling). */
  fill?: boolean;
  /** A provider the shell keeps around every page, for state that must outlive the page's visits. */
  keep?: (props: { children?: ReactNode }) => ReactNode;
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
