import { LiverpoolDashboard } from "@/components/LiverpoolDashboard";
import { loadLiverpoolDataset } from "@/lib/data/loader";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const dataset = loadLiverpoolDataset();
  return <LiverpoolDashboard initialDataset={dataset} />;
}
