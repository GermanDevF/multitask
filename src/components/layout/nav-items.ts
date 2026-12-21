import {
  CreditCardIcon,
  HandCoins,
  LayoutDashboardIcon,
  ShoppingBasket,
  UserIcon,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { title: string; url: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { title: "Inicio", url: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Deudores", url: "/debtors", icon: UserIcon },
  { title: "Préstamos", url: "/loans", icon: CreditCardIcon },
  { title: "Gastos del Hogar", url: "/expenses", icon: ShoppingBasket },
  { title: "Tarjetas", url: "/cards", icon: WalletCards },
  { title: "Ingresos", url: "/incomes", icon: HandCoins },
];

export const BOTTOM_PRIMARY = ["/dashboard", "/debtors", "/expenses"] as const;

export const MORE_ITEMS: NavItem[] = NAV_ITEMS.filter(
  (item) => !(BOTTOM_PRIMARY as readonly string[]).includes(item.url)
);

function normalizePath(path: string) {
  if (!path) return "/";
  if (path === "/") return "/";
  return path.endsWith("/") ? path.slice(0, -1) : path;
}

function toPathname(input: string): string {
  if (!input) return "/";

  // Si llega una URL absoluta, usamos el pathname real.
  if (input.startsWith("http://") || input.startsWith("https://")) {
    try {
      return normalizePath(new URL(input).pathname || "/");
    } catch {
      // Si no se puede parsear, seguimos con el fallback.
    }
  }

  // Quita query y hash, y asegura que tenga "/" al inicio.
  const withoutQueryOrHash = input.split(/[?#]/, 1)[0] ?? "/";
  const withLeadingSlash = withoutQueryOrHash.startsWith("/")
    ? withoutQueryOrHash
    : `/${withoutQueryOrHash}`;

  return normalizePath(withLeadingSlash);
}

export function isPathActive(pathname: string, url: string): boolean {
  if (!url || url === "#") return false;

  const current = toPathname(pathname);
  const target = toPathname(url);

  // Evita que "/" marque todo como activo.
  if (target === "/") return current === "/";

  return current === target || current.startsWith(`${target}/`);
}
