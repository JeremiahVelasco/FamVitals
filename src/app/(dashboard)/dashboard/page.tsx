import { getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import DashboardContent from "@/components/Dashboard";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Welcome back! Here's an overview of your family's health data.
        </p>
      </div>

      <DashboardContent userId={user.id} />
    </div>
  );
}
