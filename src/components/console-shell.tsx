"use client";

import type { LucideIcon } from "lucide-react";
import {
  Columns3,
  CreditCard,
  House,
  ImageIcon,
  LayoutDashboard,
  Stamp,
  Tags,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { OwnerResortSwitcher } from "@/components/owner-resort-switcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

export type ConsoleNavItem = {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  badge?: number;
};

const ICONS = {
  dashboard: LayoutDashboard,
  board: Columns3,
  accounting: Wallet,
  rates: Tags,
  media: ImageIcon,
  payment: CreditCard,
  bir: Stamp,
  admin: LayoutDashboard,
  owners: Users,
  resorts: House,
} as const satisfies Record<string, LucideIcon>;

export function ConsoleShell({
  brand,
  subtitle,
  userName,
  userEmail,
  links,
  resorts,
  currentResortId,
  children,
}: {
  brand: string;
  subtitle: string;
  userName: string;
  userEmail: string;
  links: ConsoleNavItem[];
  resorts?: { id: string; name: string }[];
  currentResortId?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar variant="floating" collapsible="icon">
          <SidebarHeader className="gap-3 p-3">
            <div className="flex items-center gap-2 px-1">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                U
              </span>
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate font-heading text-base leading-tight">
                  {brand}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Console</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {links.map((item) => {
                    const Icon = ICONS[item.icon];
                    const active =
                      pathname === item.href ||
                      (item.href !== "/admin" &&
                        item.href !== "/owner/dashboard" &&
                        pathname.startsWith(item.href));
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.label}
                        >
                          <Link href={item.href}>
                            <Icon />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                        {item.badge ? (
                          <SidebarMenuBadge className="rounded-full bg-destructive text-white">
                            {item.badge}
                          </SidebarMenuBadge>
                        ) : null}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-3">
            <div className="flex items-center gap-2 rounded-full bg-muted/70 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <Avatar size="sm">
                <AvatarFallback>{initials || "U"}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm font-medium">{userName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {userEmail}
                </p>
              </div>
            </div>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="bg-background">
          <header className="sticky top-3 z-20 mx-3 mt-3 flex items-center justify-between gap-3 rounded-full border border-border/70 bg-card/95 px-3 py-2 shadow-sm backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2">
              <SidebarTrigger />
              <div className="min-w-0">
                <p className="truncate font-heading text-sm">{brand}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {resorts && currentResortId ? (
                <OwnerResortSwitcher
                  resorts={resorts}
                  currentId={currentResortId}
                />
              ) : null}
              <form action="/logout" method="post">
                <Button type="submit" size="sm" variant="outline">
                  Sign out
                </Button>
              </form>
            </div>
          </header>
          <div className="flex flex-1 flex-col px-3 pb-8 pt-4 md:px-5">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
