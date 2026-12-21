"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { isPathActive } from "@/components/layout/nav-items";
import Link from "next/link";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";

type NavMainProps = {
  items: {
    title: string;
    url: string;
    icon?: LucideIcon;
    items?: NavMainProps["items"]; // Nested items for submenus
    params?: string;
  }[];
};

function buildHref(url: string, params?: string) {
  if (!params) return url;
  const trimmed = params.startsWith("?") ? params.slice(1) : params;
  return `${url}?${trimmed}`;
}

function isAnyChildActive(
  pathname: string,
  items?: NavMainProps["items"]
): boolean {
  if (!items?.length) return false;
  return items.some((child) => {
    if (isPathActive(pathname, child.url)) return true;
    return isAnyChildActive(pathname, child.items);
  });
}

export function NavMain({ items }: NavMainProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarMenu className="flex flex-col gap-2">
        {items.map((item) => {
          const key = `${item.title}/${item.url}`.toLowerCase();
          const selfActive = isPathActive(pathname, item.url);
          const childActive = isAnyChildActive(pathname, item.items);
          const isActive = selfActive || childActive;

          if (item.items?.length) {
            return (
              <Collapsible
                key={key}
                asChild
                defaultOpen={isActive}
                className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      tooltip={item.title}
                      isActive={isActive}
                      size="lg">
                      {item.icon && <item.icon className="size-5" />}
                      <span>{item.title}</span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items.map((subItem) => {
                        const subKey =
                          `${subItem.title}/${subItem.url}`.toLowerCase();
                        const subActive = isPathActive(pathname, subItem.url);
                        const subHref = buildHref(subItem.url, subItem.params);

                        return (
                          <SidebarMenuSubItem key={subKey}>
                            <SidebarMenuSubButton asChild isActive={subActive}>
                              <Link
                                href={subHref}
                                onClick={() => isMobile && setOpenMobile(false)}>
                                <span>{subItem.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            );
          }

          const href = buildHref(item.url, item.params);

          return (
            <SidebarMenuItem key={key}>
              <SidebarMenuButton
                className="justify-start"
                tooltip={item.title}
                isActive={isActive}
                asChild>
                <Link
                  href={href}
                  onClick={() => isMobile && setOpenMobile(false)}
                  className="flex items-center gap-2">
                  {item.icon && <item.icon className="size-5" />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
