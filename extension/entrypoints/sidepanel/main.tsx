import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../components/app";
import "../../assets/panel.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
