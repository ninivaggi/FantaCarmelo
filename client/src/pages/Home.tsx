import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { User, Shield, Trophy } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();

  const selectUser = (userName: string) => {
    localStorage.setItem("currentUser", userName);
    setLocation("/actions");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-foreground">Fanta Carmelo</h1>
          <p className="text-muted-foreground">Scegli il tuo giocatore</p>
          
          <Button
            className="w-full max-w-md mx-auto"
            variant="outline"
            onClick={() => setLocation("/leaderboard")}
            data-testid="button-go-to-leaderboard"
          >
            <Trophy className="w-4 h-4 mr-2" />
            Vai alla Classifica
          </Button>
        </div>

        <div className="flex flex-col md:flex-row gap-4 items-stretch">
          <Card
            className="flex-1 min-h-32 flex items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-shadow duration-150 p-6 border-l-4 border-l-blue-500"
            data-testid="button-select-lorenzo"
            onClick={() => selectUser("Lorenzo")}
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
              <h2 className="text-lg font-medium text-foreground">Lorenzo</h2>
            </div>
          </Card>

          <Card
            className="flex-1 min-h-32 flex items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-shadow duration-150 p-6 border-l-4 border-l-green-500"
            data-testid="button-select-stefano"
            onClick={() => selectUser("Stefano")}
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <h2 className="text-lg font-medium text-foreground">Stefano</h2>
            </div>
          </Card>

          <Card
            className="flex-1 min-h-32 flex items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-shadow duration-150 p-6 border-l-4 border-l-red-500"
            data-testid="button-select-admin"
            onClick={() => selectUser("Admin")}
          >
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
                  <Shield className="w-8 h-8 text-red-600 dark:text-red-400" />
                </div>
              </div>
              <h2 className="text-lg font-medium text-foreground">Admin</h2>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
