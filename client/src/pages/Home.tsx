import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { User, Settings } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();

  const selectUser = (userName: string) => {
    localStorage.setItem("currentUser", userName);
    if (userName === "Admin") {
      setLocation("/admin");
    } else {
      setLocation("/actions");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">Fanta Carmelo</h1>
          <p className="text-muted-foreground">Scegli il tuo giocatore</p>
        </div>

        <div className="space-y-4">
          <Card
            className="min-h-32 flex items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-shadow duration-150 p-6 border-2 border-primary/30"
            data-testid="button-select-lorenzo"
            onClick={() => selectUser("Lorenzo")}
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-primary" />
                </div>
              </div>
              <h2 className="text-lg font-medium text-foreground">Lorenzo</h2>
              <p className="text-xs text-muted-foreground">Giocatore 1</p>
            </div>
          </Card>

          <Card
            className="min-h-32 flex items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-shadow duration-150 p-6 border-2 border-secondary/30"
            data-testid="button-select-stefano"
            onClick={() => selectUser("Stefano")}
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-secondary" />
                </div>
              </div>
              <h2 className="text-lg font-medium text-foreground">Stefano</h2>
              <p className="text-xs text-muted-foreground">Giocatore 2</p>
            </div>
          </Card>

          <Card
            className="min-h-32 flex items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-shadow duration-150 p-6 border-2 border-destructive/30"
            data-testid="button-select-admin"
            onClick={() => selectUser("Admin")}
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
                  <Settings className="w-8 h-8 text-destructive" />
                </div>
              </div>
              <h2 className="text-lg font-medium text-foreground">Admin</h2>
              <p className="text-xs text-muted-foreground">Configurazione</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
