import { Facts } from "@/components/home/facts";
import { Hero } from "@/components/home/hero";
import { getHomeContent } from "@/lib/content";

// The tip of the day and past visits change with the date.
export const revalidate = 3600;

export default async function HomePage() {
  const content = await getHomeContent();
  return (
    <>
      <Hero />
      <Facts content={content} />
    </>
  );
}
