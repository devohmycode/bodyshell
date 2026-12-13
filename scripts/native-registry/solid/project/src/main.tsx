// The app before any component is added.
import { render } from "solid-js/web";

const root = document.getElementById("root");
if (root) render(() => <h1>Native app</h1>, root);
