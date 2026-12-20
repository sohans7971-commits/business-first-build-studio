import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { Award, BookOpenText, FileText, LayoutDashboard, LogOut, School, ScrollText } from "lucide-react";
import { toast } from "sonner";

import { lovable } from "@/integrations/lovable-client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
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
  { title: "निर्गम उतारा", to: "/gr-extract", icon: ScrollText },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const router = useRouter();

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
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="बाहेर पडा (लॉगआउट)"
              className="h-11"
              onClick={() => {
                void lovable.auth.signOut({ callbackURL: "/" }).then(async (result) => {
                  if (result.error) toast.error("बाहेर पडता आले नाही. पुन्हा प्रयत्न करा.");
                  else await router.invalidate();
                });
              }}
            >
              <LogOut className="size-4" />
              <span>बाहेर पडा (लॉगआउट)</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
