"use client";

import { useState, useTransition } from "react";
import { updateUserRoleAction, updateUserStatusAction } from "./actions";
import { Button, FormError, FormSuccess } from "@/components/ui";

export type UserItem = {
  id: number;
  name: string;
  email: string;
  role: "musico" | "admin";
  status: "ativo" | "suspenso";
  emailVerifiedAt: string | null;
  createdAtISO: string;
  isSelf: boolean;
};

export function UserRow({ user }: { user: UserItem }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [currentRole, setCurrentRole] = useState(user.role);
  const [currentStatus, setCurrentStatus] = useState(user.status);

  const run = async (
    fn: () => Promise<{ error?: string; success?: string }>,
    onOk?: () => void,
  ) => {
    setError(undefined);
    setSuccess(undefined);
    start(async () => {
      const r = await fn();
      if (r.error) setError(r.error);
      else {
        setSuccess(r.success);
        onOk?.();
      }
    });
  };

  const toggleRole = () => {
    const next = currentRole === "musico" ? "admin" : "musico";
    run(() => updateUserRoleAction(user.id, next), () => setCurrentRole(next));
  };

  const toggleStatus = () => {
    const next = currentStatus === "ativo" ? "suspenso" : "ativo";
    run(
      () => updateUserStatusAction(user.id, next),
      () => setCurrentStatus(next),
    );
  };

  return (
    <li
      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-start gap-3 ${
        currentStatus === "suspenso"
          ? "border-red-200 bg-red-50"
          : "border-zinc-200 bg-white"
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium">{user.name}</span>
          <span
            className={`text-xs rounded-full px-2 py-0.5 font-medium ${
              currentRole === "admin"
                ? "bg-blue-100 text-blue-800"
                : "bg-zinc-100 text-zinc-700"
            }`}
          >
            {currentRole === "admin" ? "Admin" : "Músico"}
          </span>
          {currentStatus === "suspenso" && (
            <span className="text-xs rounded-full px-2 py-0.5 bg-red-100 text-red-700 font-medium">
              Suspenso
            </span>
          )}
          {!user.emailVerifiedAt && (
            <span className="text-xs rounded-full px-2 py-0.5 bg-amber-100 text-amber-700">
              E-mail não verificado
            </span>
          )}
          {user.isSelf && (
            <span className="text-xs text-zinc-500">(você)</span>
          )}
        </div>
        <div className="text-sm text-zinc-600 mt-0.5">{user.email}</div>
        <div className="text-xs text-zinc-500 mt-0.5">
          Cadastrado em{" "}
          {new Date(user.createdAtISO).toLocaleDateString("pt-BR")}
        </div>
        <FormError>{error}</FormError>
        <FormSuccess>{success}</FormSuccess>
      </div>

      {!user.isSelf && (
        <div className="flex gap-2 flex-wrap shrink-0">
          <Button
            variant="secondary"
            disabled={pending}
            onClick={toggleRole}
          >
            {currentRole === "musico" ? "Tornar admin" : "Remover admin"}
          </Button>
          <Button
            variant={currentStatus === "ativo" ? "danger" : "secondary"}
            disabled={pending}
            onClick={toggleStatus}
          >
            {currentStatus === "ativo" ? "Suspender" : "Reativar"}
          </Button>
        </div>
      )}
    </li>
  );
}
