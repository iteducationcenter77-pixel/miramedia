import { Nav } from "@/components/site/client";
import { SiteFooter } from "@/components/site/Footer";
import { getSiteContent } from "@/lib/content.server";
import "../site.css";
import "./blog.css";

export default async function BlogLayout({ children }: { children: React.ReactNode }) {
  const c = await getSiteContent();
  return (
    <div className="site blog-site">
      <Nav />
      <main className="blog-main">{children}</main>
      <SiteFooter c={c} />
    </div>
  );
}
