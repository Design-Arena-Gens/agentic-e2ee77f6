import { NewsDashboard } from "@/components/news-dashboard";
import { getBiosimilarUpdates } from "@/lib/news";
import { COMPANY_SOURCES } from "@/lib/sources";
import styles from "./page.module.css";

export const revalidate = 1800;

export default async function Home() {
  const updates = await getBiosimilarUpdates();
  const generatedAt = new Date().toISOString();

  return (
    <div className={styles.page}>
      <NewsDashboard
        updates={updates}
        sources={COMPANY_SOURCES}
        generatedAt={generatedAt}
      />
    </div>
  );
}
