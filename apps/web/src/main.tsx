import "@cellwise/brand/fonts.css";
import "@cellwise/brand/tokens.css";
import "./styles/base.css";
import { render } from "solid-js/web";
import { App } from "./app";

const root = document.getElementById("root");
if (root) render(() => <App />, root);
