import { getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import VitalHistory from "@/components/VitalHistory";

export default async function HistoryPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Health History</h1>
        <p className="mt-1 text-sm text-gray-600">
          View and track your family's health vitals over time.
        </p>
      </div>

      <VitalHistory userId={user.id} />
    </div>
  );
}
