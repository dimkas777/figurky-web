import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter, MemoryRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

// GitHub Pages nevie obslúžiť čisté adresy, preto má skúšobná verzia adresy s #
const Router = import.meta.env.MODE === "pages" ? HashRouter : import.meta.env.MODE === "ukazka" ? MemoryRouter : BrowserRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
);
