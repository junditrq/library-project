"use client";

import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { LogOutIcon } from "lucide-react";

import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function LogoutButton({ className }: { className?: string }) {
  const t = useTranslations("Auth");
  const { execute, isPending } = useAction(logoutAction);

  return (
    <Button
      type="button"
      variant="ghost"
      className={className}
      onClick={() => execute()}
      disabled={isPending}
    >
      {isPending ? <Spinner /> : <LogOutIcon />}
      <span>{isPending ? t("loggingOut") : t("logout")}</span>
    </Button>
  );
}
