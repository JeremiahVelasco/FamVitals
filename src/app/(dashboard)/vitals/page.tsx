import { getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import VitalForm from "@/components/VitalForm";

export default async function VitalsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Log Vitals</h1>
        <p className="mt-1 text-sm text-gray-600">
          Record health vitals and notify your family members.
        </p>
      </div>

      <VitalForm userId={user.id} />
    </div>
  );
}
