import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import Mobile from "./Mobile.jsx";
import "./styles.css";

// Two addresses, one build: "/" is the course shown inside Canvas, "/app" is the mobile app demo.
const isMobileApp = window.location.pathname.replace(/\/+$/, "").endsWith("/app");

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isMobileApp ? <Mobile /> : <App />}
  </StrictMode>,
);
