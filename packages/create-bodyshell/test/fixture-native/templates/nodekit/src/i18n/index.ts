// The texts of a language.

import { en, type MessageKey } from './en.js';
import { fr } from './fr.js';

export type Translate = (key: MessageKey) => string;

export const translator = (language: 'en' | 'fr'): Translate => (key) => (language === 'fr' ? fr : en)[key];
