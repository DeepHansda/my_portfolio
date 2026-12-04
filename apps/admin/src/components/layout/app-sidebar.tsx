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
  SidebarRail,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  FileText,
  Inbox,
  Layers,
  LogOut,
  ShieldAlert,
  Tag,
  Wrench,
} from "lucide-react";

const navigationItems = [
  {
    label: "Projects",
    to: "/projects",
    icon: Layers,
  },

  {
    label: "Experiences",
    to: "/experiences",
    icon: BriefcaseBusiness,
  },
  {
    label: "Enquiries",
    to: "/enquiries",
    icon: Inbox,
  },
  {
    label: "Resume",
    to: "/resume",
    icon: FileText,
  },
  {
    label: "Project Categories",
    to: "/project-categories",
    icon: Tag,
  },
  {
    label: "Techs",
    to: "/techs",
    icon: Wrench,
  },
] as const;

export function AppSidebar() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    await logout();
    navigate({ to: "/login" });
  };

  const userInitials = user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : "AD";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              className="hover:bg-transparent active:bg-transparent"
            >
              <Link to="/projects" className="flex items-center gap-3">
                <div className="flex aspect-square size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0 shadow-xs">
                  <ShieldAlert className="size-5" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-semibold text-foreground">
                    Portfolio Admin
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    Workspace
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-2 py-3">
          <SidebarGroupLabel className="text-xs font-medium uppercase tracking-wider text-muted-foreground/70 px-2 mb-1.5 group-data-[collapsible=icon]:hidden">
            Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navigationItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.label}
                    className="h-10 px-3 rounded-lg transition-colors"
                  >
                    <Link
                      to={item.to}
                      className="flex w-full items-center gap-3 text-sm text-sidebar-foreground"
                      activeProps={{
                        className:
                          "!bg-sidebar-accent !text-sidebar-accent-foreground font-semibold shadow-xs",
                      }}
                    >
                      <item.icon className="size-4 shrink-0" />
                      <span className="truncate group-data-[collapsible=icon]:hidden">
                        {item.label}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:justify-center">
              <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                {userInitials}
              </div>
              <div className="flex flex-col min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <span className="truncate text-sm font-medium text-foreground leading-none">
                  Admin
                </span>
                <span className="truncate text-xs text-muted-foreground mt-1">
                  {user?.email || "admin@portfolio.local"}
                </span>
              </div>
            </div>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              tooltip="Log out"
              className="h-9 px-3 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            >
              <LogOut className="size-4 shrink-0" />
              <span className="truncate group-data-[collapsible=icon]:hidden">
                Log out
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
