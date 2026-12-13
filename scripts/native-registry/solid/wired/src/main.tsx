// The app set up as the base item's docs say: its stylesheet imports Tailwind CSS, tw-animate-css and the base, the
// class dark on <html> picks the dark theme, and the components take their words from the app, in its language.
import { render } from "solid-js/web";

import { Showcase } from "./showcase.tsx";

const root = document.getElementById("root");
if (root) render(() => <Showcase />, root);
