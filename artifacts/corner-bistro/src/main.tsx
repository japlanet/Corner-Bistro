import { createRoot } from "react-dom/client";
import App from "./App";
import { Oops } from "./components/Oops";
import { preloadArt } from "./components/Art";
import { setupOfflineAndUpdates } from "./update";
import "./index.css";

preloadArt();
createRoot(document.getElementById("root")!).render(<Oops><App /></Oops>);

// Offline play and updates for the installed app (see update.ts).
setupOfflineAndUpdates();
