import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import { DocsHeader } from "@/components/docs/docs-header";
import { source } from "@/lib/source";
import "./docs.css";

// The theme stays ours (html[data-theme] + .dark from src/lib/theme.ts), so next-themes is off.
export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <RootProvider theme={{ enabled: false }}>
      <div className="[--fd-banner-height:--spacing(16)]">
        <DocsHeader />
        <DocsLayout tree={source.getPageTree()} nav={{ title: "Sumz API", url: "/docs" }} themeSwitch={{ enabled: false }}>
          {children}
        </DocsLayout>
      </div>
    </RootProvider>
  );
}
