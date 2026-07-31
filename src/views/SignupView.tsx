"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/AuthShell";
import { ROLES, Role } from "@/lib/roles";
import { useResorts } from "@/hooks/useResorts";

const SignupView: React.FC = () => {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<Role>("server");
  const [resortId, setResortId] = useState("");
  const [creationPassword, setCreationPassword] = useState("");
  const isResortOwner = role === "resort_owner";
  const { data: resorts, isLoading: resortsLoading } = useResorts();
  const activeResorts = (resorts ?? []).filter((r) => r.status === "active");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCreationPassword, setShowCreationPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (password !== confirm) {
      const message = "Passwords do not match";
      setError(message);
      toast.error(message);
      return;
    }
    if (isResortOwner && !resortId) {
      const message = "Please select a resort";
      setError(message);
      toast.error(message);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          creationPassword,
          role,
          resortId: isResortOwner ? resortId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Signup failed");
      toast.success("Account created. Please sign in.");
      router.replace("/login");
    } catch (err: any) {
      const message = err.message || "Signup failed";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const renderPasswordToggle = (visible: boolean, onClick: () => void, label: string) => (
    <button
      type="button"
      onClick={onClick}
      className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-orange-100 hover:text-primary"
      aria-label={label}
    >
      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <AuthShell
      mode="signup"
      eyebrow="Create access"
      title="Set up a team account"
      subtitle="Create a role-based account for restaurant operations with secure dashboard access."
      footerText="Already have an account?"
      footerHref="/login"
      footerLabel="Sign in"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#2b1a10]" htmlFor="signup-username">
              Username
            </label>
            <input
              id="signup-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              minLength={3}
              className="h-12 w-full rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:ring-4 focus:ring-orange-100"
              placeholder="Choose username"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#2b1a10]" htmlFor="signup-role">
              Role
            </label>
            <select
              id="signup-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              required
              className="h-12 w-full rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm text-foreground outline-none transition-all focus:border-primary focus:bg-white focus:ring-4 focus:ring-orange-100"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isResortOwner && (
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#2b1a10]" htmlFor="signup-resort">
              Resort
            </label>
            <select
              id="signup-resort"
              value={resortId}
              onChange={(e) => setResortId(e.target.value)}
              required
              className="h-12 w-full rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm text-foreground outline-none transition-all focus:border-primary focus:bg-white focus:ring-4 focus:ring-orange-100"
            >
              <option value="">{resortsLoading ? "Loading resorts…" : "Select a resort"}</option>
              {activeResorts.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.resortName}
                </option>
              ))}
            </select>
            {!resortsLoading && activeResorts.length === 0 && (
              <p className="text-xs text-muted-foreground">No resorts yet — ask an owner to add one under Settings → Resorts.</p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#2b1a10]" htmlFor="signup-password">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={6}
              className="h-12 w-full rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 pr-12 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:ring-4 focus:ring-orange-100"
              placeholder="At least 6 characters"
            />
            {renderPasswordToggle(showPassword, () => setShowPassword((value) => !value), showPassword ? "Hide password" : "Show password")}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#2b1a10]" htmlFor="signup-confirm">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="signup-confirm"
              type={showConfirm ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              className="h-12 w-full rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 pr-12 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:ring-4 focus:ring-orange-100"
              placeholder="Re-enter password"
            />
            {renderPasswordToggle(showConfirm, () => setShowConfirm((value) => !value), showConfirm ? "Hide password" : "Show password")}
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-sm font-semibold text-[#2b1a10]" htmlFor="signup-creation-password">
            <KeyRound className="h-4 w-4 text-primary" />
            Creation Password
          </label>
          <div className="relative">
            <input
              id="signup-creation-password"
              type={showCreationPassword ? "text" : "password"}
              value={creationPassword}
              onChange={(e) => setCreationPassword(e.target.value)}
              required
              className="h-12 w-full rounded-2xl border border-orange-100 bg-orange-50/50 px-4 py-3 pr-12 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:ring-4 focus:ring-orange-100"
              placeholder="Invite or creation password"
            />
            {renderPasswordToggle(
              showCreationPassword,
              () => setShowCreationPassword((value) => !value),
              showCreationPassword ? "Hide creation password" : "Show creation password"
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#ea580c,#f59e0b)] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-500/25 disabled:pointer-events-none disabled:opacity-65"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
          Create Account
        </button>
      </form>
    </AuthShell>
  );
};

export default SignupView;
