import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { User, CheckSquare, Calendar, Trophy, Settings2, ListChecks } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();

  const selectUser = (userName: string) => {
    localStorage.setItem("currentUser", userName);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-6">
          <h1 className="text-4xl font-bold text-foreground">Fanta Carmelo</h1>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 max-w-5xl mx-auto">
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => setLocation("/actions")}
              data-testid="button-go-to-actions"
            >
              <CheckSquare className="w-6 h-6" />
              <span>Azioni</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => setLocation("/draft")}
              data-testid="button-go-to-draft"
            >
              <Calendar className="w-6 h-6" />
              <span>Draft</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => setLocation("/leaderboard")}
              data-testid="button-go-to-leaderboard"
            >
              <Trophy className="w-6 h-6" />
              <span>Classifica</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => setLocation("/admin?tab=config")}
              data-testid="button-go-to-config"
            >
              <Settings2 className="w-6 h-6" />
              <span>Configurazione</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex flex-col gap-2"
              onClick={() => setLocation("/admin?tab=actions")}
              data-testid="button-go-to-manage-actions"
            >
              <ListChecks className="w-6 h-6" />
              <span className="text-sm">Gestione Azioni</span>
            </Button>
          </div>
        </div>

        <div className="pt-8 border-t">
          <p className="text-center text-muted-foreground mb-4">Scegli il tuo giocatore</p>
          <div className="flex flex-col md:flex-row gap-4 items-stretch max-w-2xl mx-auto">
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
          </div>
        </div>
      </div>
    </div>
  );
}
