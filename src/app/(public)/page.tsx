import { loadPublicWebsiteHome } from "@/features/admin/website/data";
import { HomeView } from "@/features/website/home-view";

export const instant = false;

export default async function PublicHomePage() {
  const content = await loadPublicWebsiteHome();

  return <HomeView content={content} />;
}
