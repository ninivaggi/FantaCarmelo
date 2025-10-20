import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Trophy, TrendingUp, ArrowLeft } from "lucide-react";
import type { Week } from "@shared/schema";

interface ScoreData {
  userId: string;
  userName: string;
  weeklyScore: number;
  totalScore: number;
}

export default function LeaderboardPage() {
  const [view, setView] = useState<"weekly" | "total">("weekly");
  const [, setLocation] = useLocation();

  const { data: activeWeek } = useQuery<Week>({
    queryKey: ["/api/weeks/active"],
  });

  const { data: scores, isLoading } = useQuery<ScoreData[]>({
    queryKey: ["/api/scores", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const sortedScores = scores
    ? [...scores].sort((a, b) =>
        view === "weekly"
          ? b.weeklyScore - a.weeklyScore
          : b.totalScore - a.totalScore
      )
    : [];

  const maxScore =
    sortedScores.length > 0
      ? Math.max(...sortedScores.map((s) => (view === "weekly" ? s.weeklyScore : s.totalScore)))
      : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto space-y-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Indietro
          </Button>
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!activeWeek || !scores) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto space-y-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Indietro
          </Button>
          <Card className="p-6 text-center">
            <p className="text-muted-foreground">
              Nessun dato disponibile. Inizia una nuova settimana nella pagina Draft.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <Button
          variant="ghost"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Indietro
        </Button>
        
        <div>
          <h2 className="text-2xl font-semibold text-foreground mb-2">Classifica</h2>
          <p className="text-sm text-muted-foreground">
            Settimana {activeWeek.weekNumber}
          </p>
        </div>

        <Tabs value={view} onValueChange={(v) => setView(v as "weekly" | "total")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="weekly" data-testid="tab-weekly">
              Settimanale
            </TabsTrigger>
            <TabsTrigger value="total" data-testid="tab-total">
              Totale Stagione
            </TabsTrigger>
          </TabsList>

          <TabsContent value="weekly" className="space-y-4 mt-6">
            {sortedScores.map((score, index) => {
              const percentage = maxScore > 0 ? (score.weeklyScore / maxScore) * 100 : 0;
              return (
                <Card
                  key={score.userId}
                  className={`p-6 ${index === 0 ? "border-secondary shadow-md" : ""}`}
                  data-testid={`leaderboard-weekly-${score.userName}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {index === 0 && <Trophy className="w-6 h-6 text-secondary" />}
                        <div>
                          <h3 className="text-lg font-medium text-foreground">
                            {score.userName}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {index === 0 ? "In testa!" : `${index + 1}° posto`}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-mono font-bold text-foreground">
                          {score.weeklyScore}
                        </p>
                        <p className="text-sm text-muted-foreground">punti</p>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-secondary h-full transition-all duration-300 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="total" className="space-y-4 mt-6">
            {sortedScores.map((score, index) => {
              const percentage = maxScore > 0 ? (score.totalScore / maxScore) * 100 : 0;
              return (
                <Card
                  key={score.userId}
                  className={`p-6 ${index === 0 ? "border-primary shadow-md" : ""}`}
                  data-testid={`leaderboard-total-${score.userName}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {index === 0 && <Trophy className="w-6 h-6 text-primary" />}
                        <div>
                          <h3 className="text-lg font-medium text-foreground">
                            {score.userName}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {index === 0 ? "Campione della stagione!" : `${index + 1}° posto`}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-mono font-bold text-foreground">
                          {score.totalScore}
                        </p>
                        <p className="text-sm text-muted-foreground">punti totali</p>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-primary h-full transition-all duration-300 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </TabsContent>
        </Tabs>

        <Card className="p-4 bg-muted/30">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="w-4 h-4" />
            <p>I punteggi si aggiornano in tempo reale quando vengono completate le azioni.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
