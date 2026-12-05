// A chat box: a card holding the conversation.
import pad from 'left-pad';
import { card } from './card.ts';
import { format } from './lib/format';

export const chatBox = () => format(`${card}:${pad('chat', 6)}`);
