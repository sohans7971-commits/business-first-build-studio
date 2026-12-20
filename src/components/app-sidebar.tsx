import { Link, useRouterState } from "@tanstack/react-router";
import { Award, BookOpenText, FileText, LayoutDashboard, School } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const items = [
  { title: "डॅशबोर्ड", to: "/dashboard", icon: LayoutDashboard },
  { title: "प्रवेश व निर्गम रजिस्टर", to: "/register", icon: BookOpenText },
  { title: "शाळा सोडल्याचा दाखला", to: "/leaving-certificate", icon: FileText },
  { title: "बोनाफाईड प्रमाणपत्र", to: "/bonafide", icon: Award },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-3 px-2 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <School className="size-5" />
          </span>
          <span className="min-w-0 truncate text-base font-semibold group-data-[collapsible=icon]:hidden">
            शाळा व्यवस्थापन
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={pathname === item.to} tooltip={item.title} className="h-11">
                    <Link to={item.to}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
