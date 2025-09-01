import { getCurrentUser } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import FamilyMemberList from "@/components/FamilyMemberList";

export default async function FamilyPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Family Management</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage your family members and their notification preferences.
        </p>
      </div>

      <FamilyMemberList userId={user.id} />
    </div>
  );
}
