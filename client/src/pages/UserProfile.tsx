import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Lock, ArrowLeft, User, Trophy } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Action, CompletedAction, DraftedAction, Week } from "@shared/schema";

interface ActionWithStatus extends Action {
  isCompleted: boolean;
  isDrafted: boolean;
  isDraftedByOpponent: boolean;
  canComplete: boolean;
}

interface TotalScoreData {
  userId: string;
  userName: string;
  totalScore: number;
}

interface WeeklyScoreData {
  userId: string;
  userName: string;
  weeklyScore: number;
  totalScore: number;
}

export default function UserProfilePage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams();
  const userName = params.userName || "Lorenzo";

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

  const { data: actions, isLoading: actionsLoading } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
  });

  const { data: completedActions } = useQuery<CompletedAction[]>({
    queryKey: ["/api/completed", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: draftedActions } = useQuery<DraftedAction[]>({
    queryKey: ["/api/drafts", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: users } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/users"],
  });

  const { data: totalScores } = useQuery<TotalScoreData[]>({
    queryKey: ["/api/scores/total"],
  });

  const { data: weeklyScores } = useQuery<WeeklyScoreData[]>({
    queryKey: ["/api/scores", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const currentUserId = users?.find((u) => u.name === userName)?.id;
  const userTotalScore = totalScores?.find((s) => s.userName === userName)?.totalScore || 0;
  const userWeeklyScore = weeklyScores?.find((s) => s.userName === userName)?.weeklyScore || 0;

  const completeMutation = useMutation({
    mutationFn: async (actionId: string) => {
      return apiRequest("POST", "/api/completed", {
        weekId: activeWeek!.id,
        actionId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/completed"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scores"] });
      toast({
        title: "Azione completata!",
        description: "Il punteggio è stato aggiornato.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Errore",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getActionsWithStatus = (): ActionWithStatus[] => {
    if (!actions || !activeWeek) return [];

    return actions.map((action) => {
      const isCompleted = completedActions?.some(
        (ca) => ca.actionId === action.id && ca.userId === currentUserId
      ) || false;

      const isDrafted = draftedActions?.some(
        (da) => da.actionId === action.id && da.userId === currentUserId
      ) || false;

      const isDraftedByOpponent = draftedActions?.some(
        (da) => da.actionId === action.id && da.userId !== currentUserId
      ) || false;

      return {
        ...action,
        isCompleted,
        isDrafted,
        isDraftedByOpponent,
        canComplete: isDrafted && !isCompleted,
      };
    });
  };

  const groupedActions = () => {
    const actionsWithStatus = getActionsWithStatus();
    return {
      1: actionsWithStatus.filter((a) => a.points === 1),
      2: actionsWithStatus.filter((a) => a.points === 2),
      3: actionsWithStatus.filter((a) => a.points === 3),
      5: actionsWithStatus.filter((a) => a.points === 5),
    };
  };

  const getPointColor = (points: number) => {
    switch (points) {
      case 1:
        return "border-l-primary";
      case 2:
        return "border-l-secondary";
      case 3:
        return "border-l-chart-3";
      case 5:
        return "border-l-accent";
      default:
        return "border-l-muted";
    }
  };

  const getPointBadgeColor = (points: number) => {
    switch (points) {
      case 1:
        return "bg-primary text-primary-foreground";
      case 2:
        return "bg-secondary text-secondary-foreground";
      case 3:
        return "bg-chart-3 text-white";
      case 5:
        return "bg-accent text-accent-foreground";
      default:
        return "";
    }
  };

  const getUserColor = (name: string) => {
    return name === "Lorenzo" 
      ? { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400", border: "border-blue-500" }
      : { bg: "bg-green-500/10", text: "text-green-600 dark:text-green-400", border: "border-green-500" };
  };

  const userColor = getUserColor(userName);

  if (actionsLoading) {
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
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const grouped = groupedActions();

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

        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-full ${userColor.bg} flex items-center justify-center`}>
            <User className={`w-8 h-8 ${userColor.text}`} />
          </div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-user-name">
            {userName}
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Trophy className="w-4 h-4" />
                <p className="text-sm font-medium">Punteggio Totale</p>
              </div>
              <p className="text-4xl font-mono font-bold text-foreground" data-testid="text-total-score">
                {userTotalScore}
              </p>
              <p className="text-xs text-muted-foreground">punti totali stagione</p>
            </div>
          </Card>

          <Card className="p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Trophy className="w-4 h-4" />
                <p className="text-sm font-medium">Punteggio Settimanale</p>
              </div>
              {activeWeek ? (
                <>
                  <p className="text-4xl font-mono font-bold text-foreground" data-testid="text-weekly-score">
                    {userWeeklyScore}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Settimana {activeWeek.weekNumber}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground pt-2" data-testid="text-week-ended">
                  Settimana appena conclusa
                </p>
              )}
            </div>
          </Card>
        </div>

        {!activeWeek ? (
          <Card className="p-6 text-center">
            <p className="text-muted-foreground">
              Nessuna settimana attiva. Non ci sono azioni disponibili al momento.
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">Azioni Disponibili</h2>
              <p className="text-sm text-muted-foreground">
                Completa le azioni che hai selezionato durante il draft per guadagnare punti
              </p>
            </div>

            {Object.entries(grouped).map(([points, actions]) => (
              <div key={points} className="space-y-3">
                <h3 className="text-lg font-medium text-foreground">
                  Azioni +{points} {points === "5" && "⭐ SPECIAL"}
                </h3>
                <div className="space-y-2">
                  {actions.map((action: ActionWithStatus) => (
                    <Card 
                      key={action.id} 
                      className={`p-4 border-l-4 ${getPointColor(action.points)}`}
                      data-testid={`action-${action.id}`}
                    >
                      <div className="flex items-center gap-4">
                        <Checkbox
                          checked={action.isCompleted}
                          disabled={!action.canComplete || completeMutation.isPending}
                          onCheckedChange={() => completeMutation.mutate(action.id)}
                          data-testid={`checkbox-${action.id}`}
                        />
                        <div className="flex-1">
                          <p className={`font-medium ${action.isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
                            {action.name}
                          </p>
                          {action.isDraftedByOpponent && (
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              Selezionata dall'avversario
                            </p>
                          )}
                          {!action.isDrafted && !action.isCompleted && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Non selezionata durante il draft
                            </p>
                          )}
                        </div>
                        <Badge className={`${getPointBadgeColor(action.points)} font-mono`}>
                          +{action.points}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
