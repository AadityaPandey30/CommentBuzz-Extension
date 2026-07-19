import { defineManifest } from "@crxjs/vite-plugin";
import pkg from "./package.json";

export default defineManifest({
  manifest_version: 3,
  name: "AI LinkedIn Comment Assistant",
  version: pkg.version,
  description:
    "Analyzes the LinkedIn post you're viewing and drafts on-brand comment suggestions for you to review and copy. Never posts, likes, or comments on your behalf.",
  action: {
    default_title: "Open AI Comment Assistant",
  },
  permissions: ["sidePanel", "storage", "activeTab", "scripting"],
  host_permissions: ["https://www.linkedin.com/*", "http://localhost:3000/*"],
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  content_scripts: [
    {
      matches: ["https://www.linkedin.com/*"],
      js: ["src/content/index.ts"],
      run_at: "document_idle",
    },
  ],
  side_panel: {
    default_path: "src/sidepanel/index.html",
  },
});
