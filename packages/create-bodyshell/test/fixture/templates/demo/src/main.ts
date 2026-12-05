// Demo App entry, id com.example.demo-app
import { button } from './controls';
// @bodyshell:if agents
import { chat } from './agents/chat';
// @bodyshell:end
// @bodyshell:if gallery && agents
import { agentsGallery } from './gallery/agents';
// @bodyshell:else
const agentsGallery = null;
// @bodyshell:end
export const routes = [
  button,
  // @bodyshell:if agents
  chat,
  // @bodyshell:end
];
