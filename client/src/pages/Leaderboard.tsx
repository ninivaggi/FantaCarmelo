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

interface TotalScoreData {
  userId: string;
  userName: string;
  totalScore: number;
}

export default function LeaderboardPage() {
  const [view, setView] = useState<"weekly" | "total">("weekly");
  const [, setLocation] = useLocation();

  const { data: activeWeek } = useQuery<Week | null>({
    queryKey: ["/api/weeks/active"],
    retry: false,
    queryFn: async () => {
      try {
        const response = await fetch("/api/weeks/active");
        if (response.status === 404) {
          return null;
        }
        if (!response.ok) {
          throw new Error("Failed to fetch active week");
        }
        return response.json();
      } catch (error) {
        return null;
      }
    },
  });

  const { data: weeklyScores } = useQuery<ScoreData[]>({
    queryKey: ["/api/scores", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: totalScores, isLoading } = useQuery<TotalScoreData[]>({
    queryKey: ["/api/scores/total"],
  });

  const sortedWeeklyScores = weeklyScores
    ? [...weeklyScores].sort((a, b) => b.weeklyScore - a.weeklyScore)
    : [];

  const sortedTotalScores = totalScores
    ? [...totalScores].sort((a, b) => b.totalScore - a.totalScore)
    : [];

  const maxWeeklyScore =
    sortedWeeklyScores.length > 0
      ? Math.max(...sortedWeeklyScores.map((s) => s.weeklyScore))
      : 0;

  const maxTotalScore =
    sortedTotalScores.length > 0
      ? Math.max(...sortedTotalScores.map((s) => s.totalScore))
      : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-2 sm:p-4">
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

  return (
    <div className="min-h-screen bg-background p-2 sm:p-4">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
        <Button
          variant="ghost"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Indietro
        </Button>
        
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground mb-1 sm:mb-2">Classifica</h2>
          {activeWeek && (
            <p className="text-xs sm:text-sm text-muted-foreground">
              Settimana {activeWeek.weekNumber}
            </p>
          )}
        </div>

        <Tabs value={view} onValueChange={(v) => setView(v as "weekly" | "total")}>
          <TabsList className="grid w-full grid-cols-2 h-9 sm:h-10">
            <TabsTrigger value="weekly" data-testid="tab-weekly" className="text-xs sm:text-sm">
              Settimanale
            </TabsTrigger>
            <TabsTrigger value="total" data-testid="tab-total" className="text-xs sm:text-sm">
              Totale Stagione
            </TabsTrigger>
          </TabsList>

          <TabsContent value="weekly" className="space-y-3 sm:space-y-4 mt-4 sm:mt-6">
            {!activeWeek ? (
              <Card className="p-4 sm:p-6 text-center" data-testid="no-weekly-data">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Nessun dato disponibile. Inizia una nuova settimana nella pagina Draft.
                </p>
              </Card>
            ) : (
              sortedWeeklyScores.map((score, index) => {
                const percentage = maxWeeklyScore > 0 ? (score.weeklyScore / maxWeeklyScore) * 100 : 0;
                return (
                  <Card
                    key={score.userId}
                    className={`p-4 sm:p-6 ${index === 0 ? "border-secondary shadow-md" : ""}`}
                    data-testid={`leaderboard-weekly-${score.userName}`}
                  >
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                          {index === 0 && <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-secondary flex-shrink-0" />}
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-medium text-foreground truncate">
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
              })
            )}
          </TabsContent>

          <TabsContent value="total" className="space-y-4 mt-6">
            {sortedTotalScores.map((score, index) => {
              const percentage = maxTotalScore > 0 ? (score.totalScore / maxTotalScore) * 100 : 0;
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
