import "./styles.css";
import { IcpepApp } from "./icpep-app";
import { startSite } from "./loading";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("The app container is missing.");
}
const appRoot = app;

async function initApp(): Promise<void> {
  await new IcpepApp(appRoot).start();
}

if (document.readyState === "complete") {
  void startSite(initApp);
} else {
  window.addEventListener("load", () => void startSite(initApp), { once: true });
}