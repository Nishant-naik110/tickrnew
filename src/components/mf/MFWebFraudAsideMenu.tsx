
"use client";
import clsx from "clsx";
import {
  ChevronUp,
  Dot,
  Check,
  ChartNoAxesCombined,
  Columns2,
  LayoutDashboard,
  ChartLine,
  Cog,
  BookImage,
} from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import React, { useRef, useEffect, useState } from "react";
import ToastContent, { ToastType } from "./ToastContent";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePackage } from "./PackageContext";
import { fetchMenuWithPackage } from "@/lib/menu-utils";
// Create a client
const queryClient = new QueryClient();

type MenuItem = {
  title: string;
  icon: React.ReactNode;
  subMenu?: MenuItem[];
  route?: string;
  embeddedMenu?: boolean;
  url?: string;
};

type ApiMenuItem = {
  Name: string;
  Route: string;
  Icon: string;
  Permission: string[];
  SubMenus: ApiMenuItem[];
  EmbeddedMenu?: boolean;
  Url?: string;
};



const convertApiResponseToMenu = (apiMenu: ApiMenuItem[] = []): MenuItem[] => {
  return (apiMenu || []).map((item) => {
    const parseSvgString = (svgString?: string) => {
      // If no icon string, return fallback (16px to match subicons)
      if (!svgString || typeof svgString !== "string") {
        return <Dot size={16} />;
      }

      try {
        const cleanSvg = svgString
          .replace(/\\"/g, '"')
          .replace(/class=/g, "className=");

        const div = document.createElement("div");
        div.innerHTML = cleanSvg.trim();

        const svgElement = div.firstChild as SVGElement | null;

        // If parsing fails or not an SVG, fallback
        if (!svgElement || svgElement.tagName.toLowerCase() !== "svg") {
          return <Dot size={18} />;
        }

        const attributes: { [key: string]: string } = {};
        Array.from(svgElement.attributes || []).forEach((attr) => {
          const reactAttr = attr.name.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
          attributes[reactAttr] = attr.value;
        });

        return (
          <svg {...attributes}>
            {Array.from(svgElement.children || []).map((child, index) => {
              const TagName = child.tagName;
              const props = Object.fromEntries(
                Array.from(child.attributes || []).map((attr) => [attr.name, attr.value])
              );
              return React.createElement(TagName, { ...props, key: index });
            })}
          </svg>
        );
      } catch (err) {
        // console.error("Error parsing SVG:", err, svgString);
        return <Dot size={16} />;
      }
    };

    return {
      title: item?.Name ?? "Untitled",
      icon: parseSvgString(item?.Icon),
      route: item?.Route || undefined,
      subMenu: item?.SubMenus?.length
        ? convertApiResponseToMenu(item.SubMenus)
        : undefined,
    };
  });
};

function MFWebFraudAsideMenuContent({
  isExpanded = true,
  onHover = (e: boolean) => console.log(e),
  theme = "light",
}) {
  const router = useRouter();
  const pathName = usePathname();

  const [menuData, setMenuData] = useState<MenuItem[]>([]);
  const [toastData, setToastData] = useState<{
    type: ToastType;
    title: string;
    description?: string;
    variant?: "default" | "destructive" | null;
  } | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const { selectedPackage } = usePackage();

  // API call to fetch menu data with package name
  const fetchMenuData = async () => {
    try {
      const token = localStorage.getItem("IDToken");
      if (!token) {
        console.error("No token available");
        return;
      }

      // Get the current product name from the pathname
      let productName = "Tickr"; // fallback
      if (pathName.startsWith("/app")) {
        productName = "App Performance";
      } else if (pathName.startsWith("/web/")) {
        productName = "Web Performance";
      } else if (pathName.startsWith("/brand-infringement")) {
        productName = "Brand Infringement";
      } else if (pathName.startsWith("/transaction-laundering")) {
        productName = "Transaction Laundering";
      }
      else if (pathName.startsWith("/investment")) {
        productName = "Investment Scam";
      }

      else if (pathName.startsWith("/tickr")) {
        productName = "Tickr";
      }

      const menuData = await fetchMenuWithPackage(token, productName, selectedPackage);
      const convertedMenu = convertApiResponseToMenu(menuData);
      // console.log("Converted menu:", convertedMenu);

      setMenuData(convertedMenu);
    } catch (error) {
      console.error("Error fetching menu:", error);

    }
  };

  useEffect(() => {
    if (!isInitialized) {
      fetchMenuData();
      setIsInitialized(true);
    }
  }, [isInitialized]);


  const displayMenu = [...menuData];



  // Only call API when selectedPackage changes
  useEffect(() => {
    if (isInitialized && selectedPackage) {
      fetchMenuData();
    }
  }, [selectedPackage]);

  // Use fallback menu if API data is empty or failed
  // const displayMenu = menuData;

  const getAllRoutes = (menu: MenuItem[]): string[] => {
    let routes: string[] = [];
    menu.forEach((item) => {
      if (item.route) {
        routes.push(item.route);
      }
      if (item.subMenu) {
        routes = routes.concat(getAllRoutes(item.subMenu));
      }
    });
    return routes;
  };

  useEffect(() => {
    if (pathName === "/webfraud/DashboardPage/NotFound") return;

    const skipMenuValidationRoutes = [
      "/transactional-laundering/mule-accounts/reportingtool/generate",
    ];
    if (skipMenuValidationRoutes.some((route) => pathName === route || pathName.startsWith(route + "/"))) {
      return;
    }

    if (displayMenu.length > 0 && pathName.startsWith("/webfraud/")) {
      const allRoutes = getAllRoutes(displayMenu);
      const isValidRoute = allRoutes.some((route) => route && (pathName === route || pathName.startsWith(route + "/")));
      if (!isValidRoute) {
        router.push("/dashboard/summary");
      }
    }

    if (displayMenu.length > 0 && getAllRoutes(displayMenu).length === 0 && pathName.startsWith("/webfraud/")) {
      router.push("/web-analytics/dashboardPage/NotFound");
    }

  }, [displayMenu, pathName, router]);

  return (
    <div
      className={clsx(
        "fixed left-0 top-0 z-[20] flex h-screen flex-col bg-clip-border text-gray-300 shadow-xl transition-all",
        {
          "bg-gray-900": theme === "dark",
          "bg-secondary": theme === "light",
          "w-[14rem] max-w-[14rem] p-2": isExpanded,
          "w-[4rem] p-1": !isExpanded,
        }
      )}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >

      <div className="flex items-center justify-center py-3 ">
        {isExpanded ? (
          <Image
            src="https://infringementportalcontent.mfilterit.com/images/media/logos/mfilterit-white-logo.png"
            alt="logo"
            width={160}
            height={28}
            priority
          />
        ) : (
          <Image
            src="https://infringementportalcontent.mfilterit.com/images/Icon.png"
            alt="logo"
            width={32}
            height={32}
            priority
          />
        )}
      </div>
      {toastData && (
        <ToastContent
          type={toastData.type}
          title={toastData.title}
          description={toastData.description}
          variant={toastData.variant}
        />
      )}

      <nav className="text-blue-gray-700 flex flex-col gap-1 overflow-auto font-sans text-base font-normal">
        {displayMenu.map((v, i) => (
          <MenuItem key={i} {...v} isExpanded={isExpanded} theme={theme} />
        ))}
      </nav>
    </div>
  );
}

function MFWebFraudAsideMenu(props: {
  isExpanded?: boolean;
  onHover?: (e: boolean) => void;
  theme?: string;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <MFWebFraudAsideMenuContent {...props} />
    </QueryClientProvider>
  );
}

export default MFWebFraudAsideMenu;

type MenuItemProps = MenuItem & { isExpanded?: boolean; theme?: string };

function MenuItem({
  title = "Dashboard",
  icon = "",
  route,
  subMenu = [],
  isExpanded,
  theme,
  embeddedMenu = false,
  url,
}: MenuItemProps & { embeddedMenu?: boolean; url?: string }) {
  const pathName = usePathname();
  const router = useRouter();

  // Helper to check if this menu or any of its submenus is active
  const isRouteActive = (itemRoute: string | undefined, subMenu: MenuItem[]): boolean => {
    if (itemRoute && pathName === itemRoute) return true;
    return subMenu.some((sub) => isRouteActive(sub.route, sub.subMenu || []));
  };

  // Open if this menu or any of its submenus is active
  const [Open, setOpen] = useState(() => isRouteActive(route, subMenu));

  useEffect(() => {
    // Expand/collapse when route changes
    setOpen(isRouteActive(route, subMenu));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathName]);

  return (
    <div className="relative my-1 block w-full">
      {/* Main menu button */}
      <button
        type="button"
        className={clsx(
          "flex w-full select-none items-center rounded-lg py-2 px-2 text-left font-sans text-base font-semibold leading-snug antialiased transition-colors",
          { "justify-start": isExpanded },
          { "justify-center": !isExpanded },
          {
            "bg-gray-700 hover:bg-primary text-white":
              theme === "dark" && pathName === route,
            "bg-gray-700 hover:bg-primary":
              theme === "dark" && pathName !== route,
            "bg-primary text-white":
              theme === "light" && pathName === route,
            "bg-secondary hover:bg-primary":
              theme === "light" && pathName !== route,
          }
        )}
        onClick={() => {
          if (embeddedMenu && url && route) {
            router.push(`${route}?url=${encodeURIComponent(url)}`);
          } else if (route) {
            router.push(route);
          }
          if (subMenu.length > 0) setOpen(!Open);
        }}
      >
        {/* Icon — same size as subicons (16px) with constrained SVG */}
        <div className="grid h-4 w-4 shrink-0 place-items-center [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0">
          {icon || <Dot size={16} />}
        </div>

        {/* Title — only when expanded */}
        {isExpanded && (
          <p
            title={title}
            className="ml-2 mr-auto overflow-hidden text-ellipsis whitespace-nowrap font-normal"
            style={{ fontSize: "0.7rem" }}
          >
            {title}
          </p>
        )}

        {/* Chevron */}
        {subMenu.length > 0 && isExpanded && (
          <ChevronUp
            size={14}
            className={clsx("ml-2 transition-transform", {
              "rotate-180": !Open,
            })}
          />
        )}
      </button>

      {/* Expanded submenu */}
      {subMenu.length > 0 && isExpanded && (
        <div
          className={clsx(
            "ml-4 overflow-hidden transition-all",
            Open ? "max-h-[500px]" : "max-h-0"
          )}
        >
          {subMenu.map((v, i) => (
            <MenuItem key={i} {...v} isExpanded={isExpanded} theme={theme} />
          ))}
        </div>
      )}


      {subMenu.length > 0 && !isExpanded && (
        <div className="flex flex-col items-center gap-3 mt-2">
          {subMenu.map((v, i) => {
            const isActive = isRouteActive(v.route, v.subMenu || []);

            return (
              <button
              key={i}
              title={v.title}
              onClick={() => v.route && router.push(v.route)}
              className={clsx(
                "flex items-center justify-center rounded-md transition-all",
                "p-2", 
                "hover:bg-primary/80",
                {
                  "bg-white/25 ring-1 ring-white/30":
                    theme === "dark" && isActive,
                  "bg-gray-300/40 ring-1 ring-gray-400/40":
                    theme === "light" && isActive,
                }
              )}
            >
              <div className="h-4 w-4 flex shrink-0 items-center justify-center [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0">
                {v.icon || <Dot size={16} />}
              </div>
            </button>
            
            );
          })}
        </div>
      )}


    </div>
  )
}
