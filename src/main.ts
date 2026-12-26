import "./styles.css";
import { IcpepApp } from "./icpep-app";
import { startSite } from "./loading";
import { startPageScrollbar } from "./page-scrollbar";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("The app container is missing.");
}
const appRoot = app;

async function initApp(): Promise<void> {
  await new IcpepApp(appRoot).start();
}

startPageScrollbar();
void startSite(initApp);