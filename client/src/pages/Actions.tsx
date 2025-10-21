import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Lock, ArrowLeft } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Action, CompletedAction, DraftedAction, Week } from "@shared/schema";

interface ActionWithStatus extends Action {
  isCompleted: boolean;
  isDrafted: boolean;
  isDraftedByOpponent: boolean;
  canComplete: boolean;
}

export default function ActionsPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const currentUser = localStorage.getItem("currentUser") || "Lorenzo";

  const { data: activeWeek, isLoading: weekLoading } = useQuery<Week>({
    queryKey: ["/api/weeks/active"],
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

  const currentUserId = users?.find((u) => u.name === currentUser)?.id;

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

  const uncompleteMutation = useMutation({
    mutationFn: async (actionId: string) => {
      return apiRequest("DELETE", "/api/completed", {
        weekId: activeWeek!.id,
        actionId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/completed"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scores"] });
      toast({
        title: "Azione rimossa",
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

  if (weekLoading || actionsLoading) {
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
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!activeWeek) {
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
          <Card className="p-4 sm:p-6 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground">
              Nessuna settimana attiva. Vai alla pagina Draft per iniziare una nuova settimana.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  const grouped = groupedActions();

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
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground mb-1 sm:mb-2">Azioni Settimanali</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Settimana {activeWeek.weekNumber} • Seleziona le azioni completate da Carmelo
          </p>
        </div>

        {Object.entries(grouped).map(([points, actions]) => (
          <div key={points} className="space-y-2">
            <h3 className="text-base sm:text-lg font-medium text-foreground">
              Azioni +{points} {points === "5" && "⭐ SPECIAL"}
            </h3>
            <div className="space-y-2">
              {actions.map((action) => (
                <Card
                  key={action.id}
                  className={`border-l-4 ${getPointColor(action.points)} transition-all duration-200 ${
                    action.isCompleted ? "bg-muted/30" : ""
                  } ${!action.canComplete && !action.isCompleted ? "opacity-50" : ""}`}
                  data-testid={`action-${action.id}`}
                >
                  <div className="p-2 sm:p-4 flex items-center gap-2 sm:gap-4 min-h-12 sm:min-h-16">
                    <div className="flex-shrink-0">
                      {action.canComplete || action.isCompleted ? (
                        <Checkbox
                          checked={action.isCompleted}
                          onCheckedChange={() => {
                            if (action.isCompleted) {
                              uncompleteMutation.mutate(action.id);
                            } else {
                              completeMutation.mutate(action.id);
                            }
                          }}
                          disabled={completeMutation.isPending || uncompleteMutation.isPending}
                          data-testid={`checkbox-action-${action.id}`}
                        />
                      ) : (
                        <Lock className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-base text-foreground break-words">{action.name}</p>
                      {action.isDraftedByOpponent && (
                        <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                          Scelta dall'avversario
                        </p>
                      )}
                      {!action.isDrafted && !action.isDraftedByOpponent && (
                        <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                          Non scelta nel draft
                        </p>
                      )}
                    </div>
                    <Badge className={`${getPointBadgeColor(action.points)} font-mono text-xs flex-shrink-0`}>
                      +{action.points}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
