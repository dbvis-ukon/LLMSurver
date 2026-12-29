
import "@styles/globals.css";
import {createRoot} from 'react-dom/client';
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <main className="text-foreground bg-background">
    <App />
  </main>
);
