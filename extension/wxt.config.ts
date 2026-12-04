import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";
import { appMatchPattern, appUrlFor } from "./lib/app-url";

const FIREFOX_SETTINGS = {
  id: "extension@sumz.roobi.dev",
  strict_min_version: "115.0",
  data_collection_permissions: { required: ["websiteContent"] },
};

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
    resolve: { dedupe: ["zod"] },
  }),
  manifest: ({ mode, browser }) => {
    const appUrl = appUrlFor(mode, process.env.WXT_APP_URL);
    return {
      name: "Sumz AI: summarize any article",
      short_name: "Sumz",
      description: "Summarize the article you're reading in three clear sentences, saved to your Sumz library.",
      permissions: ["activeTab", "scripting", "storage", "contextMenus"],
      host_permissions: [appMatchPattern(appUrl)],
      action: { default_title: "Open Sumz", default_icon: { 16: "icon/16.png", 32: "icon/32.png", 48: "icon/48.png" } },
      commands: {
        "summarize-page": { suggested_key: { default: "Alt+Shift+S" }, description: "Summarize this page with Sumz" },
      },
      ...(browser === "firefox" ? { browser_specific_settings: { gecko: FIREFOX_SETTINGS } } : {}),
    };
  },
});
