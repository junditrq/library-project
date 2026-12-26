"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ClipboardListIcon, LibraryIcon } from "lucide-react";

import { LogoutButton } from "@/components/logout-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useDirection } from "@/components/ui/direction";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function AppSidebar({
  user,
}: {
  user: { id: string; name: string };
}) {
  const tCommon = useTranslations("Common");
  const tNav = useTranslations("Nav");
  const direction = useDirection();
  const side = direction === "rtl" ? "right" : "left";

  return (
    <Sidebar
      side={side}
      mobileTitle={tCommon("appName")}
      mobileDescription={tNav("sidebarDescription")}
      mobileCloseLabel={tCommon("close")}
    >
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <LibraryIcon className="size-5" />
          <span className="truncate font-semibold">{tCommon("appName")}</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{tNav("navigation")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href="/" />}
                  isActive
                  tooltip={tNav("orders")}
                >
                  <ClipboardListIcon />
                  <span>{tNav("orders")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
          <Avatar size="sm">
            <AvatarFallback>
              {user.name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {user.name}
          </span>
        </div>
        <LogoutButton className="w-full justify-start" />
      </SidebarFooter>
    </Sidebar>
  );
}
