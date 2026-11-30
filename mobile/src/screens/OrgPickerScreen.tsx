import { useState } from "react";
import { useUser, useClerk } from "@clerk/react";
import { Building2, Loader2, LogOut, Plus } from "lucide-react";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { errorMessage } from "@/lib/authUi";

export function OrgPickerScreen() {
  const { user } = useUser();
  const { signOut, setActive, createOrganization } = useClerk();
  const memberships = user?.organizationMemberships ?? [];
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const creatingFirst = memberships.length === 0;

  async function pick(orgId: string) {
    await setActive({ organization: orgId });
  }

  async function create() {
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const org = await createOrganization({ name: name.trim() });
      await setActive({ organization: org.id });
    } catch (e) {
      setError(errorMessage(e, "Could not create your company"));
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-[#0d1f17] px-4 py-12 md:justify-center">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-white">{creatingFirst ? "Set up your company" : "Choose a workspace"}</h1>
        <p className="mt-1 text-sm text-emerald-300">
          {creatingFirst
            ? "Your deals are saved to your company so your team can share them."
            : "Select the organization you want to work in"}
        </p>
      </div>

      <div className="grid gap-3">
        {memberships.map((m) => (
          <button
            key={m.organization.id}
            onClick={() => pick(m.organization.id)}
            className="flex items-center gap-4 rounded-xl bg-white/10 px-4 py-4 text-left transition hover:bg-white/20"
          >
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-emerald-700">
              <Building2 className="size-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-white">{m.organization.name}</p>
              <p className="text-xs text-emerald-300 capitalize">{m.role.replace("org:", "")}</p>
            </div>
          </button>
        ))}

        {creatingFirst || showCreate ? (
          <div className="rounded-2xl bg-white p-5">
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Company name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && create()}
              onClick={e => (e.target as HTMLInputElement).focus()}
              autoComplete="organization"
              placeholder="e.g. Smith Property Investments"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-700 focus:border-transparent"
            />
            {error && <p className="mt-3 text-xs text-red-500">{error}</p>}
            <button
              onClick={create}
              disabled={creating || !name.trim()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:scale-95 transition-transform"
            >
              {creating && <Loader2 className="size-4 animate-spin" />}
              {creating ? "Creating…" : "Create company and start free trial"}
            </button>
            <p className="mt-3 text-center text-xs text-gray-400">7 days of full access. No card needed.</p>
            {creatingFirst && (
              <p className="mt-3 text-center text-xs text-gray-400">
                Joining a teammate&apos;s company? Ask them to send you an invite, then sign in again.
              </p>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-700 px-4 py-4 text-sm font-semibold text-emerald-300 active:scale-95"
          >
            <Plus className="size-4" /> Create a new company
          </button>
        )}
      </div>

      <div className="mt-auto flex justify-center gap-6 pt-8 text-sm">
        <button onClick={() => signOut()} className="flex items-center gap-2 text-emerald-400">
          <LogOut className="size-4" /> Sign out
        </button>
        <DeleteAccountButton className="text-red-300" />
      </div>
    </div>
  );
}
