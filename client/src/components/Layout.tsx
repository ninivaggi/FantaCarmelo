import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, CheckSquare, Calendar, Trophy, Settings, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location, setLocation] = useLocation();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const currentUser = localStorage.getItem("currentUser") || "Guest";

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const allNavItems = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/actions", icon: CheckSquare, label: "Azioni" },
    { path: "/draft", icon: Calendar, label: "Draft" },
    { path: "/leaderboard", icon: Trophy, label: "Classifica" },
    { path: "/admin", icon: Settings, label: "Gestione" },
  ];

  // Lorenzo e Stefano vedono solo Home, Azioni e Draft
  const isLimitedUser = currentUser === "Lorenzo" || currentUser === "Stefano";
  const navItems = isLimitedUser 
    ? allNavItems.filter(item => ["/", "/actions", "/draft"].includes(item.path))
    : allNavItems;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 md:ml-64">
        <div className="max-w-4xl mx-auto md:max-w-none md:mx-0 flex h-14 items-center justify-between px-4">
          <div>
            <h1 className="text-lg font-semibold text-foreground">Fanta Carmelo</h1>
            <p className="text-xs text-muted-foreground">{currentUser}</p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            data-testid="button-theme-toggle"
          >
            {theme === "light" ? (
              <Moon className="w-5 h-5" />
            ) : (
              <Sun className="w-5 h-5" />
            )}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto md:max-w-none md:mx-0 md:ml-64 p-4 md:p-6 md:py-8">
        {children}
      </main>

      {/* Bottom Navigation - Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="flex items-center justify-around h-16 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            return (
              <Button
                key={item.path}
                variant="ghost"
                size="icon"
                onClick={() => setLocation(item.path)}
                className={`flex flex-col h-auto py-2 px-3 gap-1 ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs">{item.label}</span>
              </Button>
            );
          })}
        </div>
      </nav>

      {/* Side Navigation - Desktop */}
      <nav className="hidden md:block fixed left-0 top-0 bottom-0 w-64 border-r bg-card p-4 z-50">
        <div className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            return (
              <Button
                key={item.path}
                variant={isActive ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => setLocation(item.path)}
                data-testid={`nav-desktop-${item.label.toLowerCase()}`}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.label}
              </Button>
            );
          })}
        </div>
      </nav>

    </div>
  );
}
