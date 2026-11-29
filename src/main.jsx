import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./global.css";
import { App } from "./App.jsx";
import { JuegoProvider } from "./state/JuegoProvider.jsx";
import { ToastProvider } from "./state/ToastProvider.jsx";
import { applyTheme, watchSystemTheme } from "./lib/theme.js";

applyTheme();
watchSystemTheme();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ToastProvider>
      <JuegoProvider>
        <App />
      </JuegoProvider>
    </ToastProvider>
  </StrictMode>
);
