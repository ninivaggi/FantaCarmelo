import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Layout } from "@/components/Layout";
import { CheckCircle2, Circle, Lock, Calendar, AlertCircle } from "lucide-react";
import type { Action, DraftedAction, Week, WeeklyConfig } from "@shared/schema";

interface ActionWithDraftStatus extends Action {
  isSelected: boolean;
  isSelectedByOpponent: boolean;
}

export default function DraftPage() {
  const { toast } = useToast();
  const currentUser = localStorage.getItem("currentUser") || "Lorenzo";
  const [selectedActions, setSelectedActions] = useState<string[]>([]);

  const { data: activeWeek, isLoading: weekLoading } = useQuery<Week>({
    queryKey: ["/api/weeks/active"],
  });

  const { data: actions, isLoading: actionsLoading } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
  });

  const { data: draftedActions, isLoading: draftsLoading } = useQuery<DraftedAction[]>({
    queryKey: ["/api/drafts", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: weeklyConfig } = useQuery<WeeklyConfig>({
    queryKey: ["/api/config", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: users } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/users"],
  });

  const currentUserId = users?.find((u) => u.name === currentUser)?.id;

  const config = weeklyConfig || {
    actions1: 2,
    actions2: 2,
    actions3: 1,
    actionsSpecial: 0,
  };

  const totalLimit = config.actions1 + config.actions2 + config.actions3 + config.actionsSpecial;

  const newWeekMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/weeks/new", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/weeks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/drafts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/completed"] });
      setSelectedActions([]);
      toast({
        title: "Nuova settimana creata!",
        description: "Ora puoi fare il tuo draft.",
      });
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: async (actionIds: string[]) => {
      return apiRequest("POST", "/api/drafts", {
        weekId: activeWeek!.id,
        actionIds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts"] });
      setSelectedActions([]);
      toast({
        title: "Draft salvato!",
        description: `Hai selezionato ${totalLimit} azioni.`,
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

  const userHasDrafted = draftedActions?.some((da) => da.userId === currentUserId) || false;

  const getSelectedCounts = () => {
    if (!actions) return { 1: 0, 2: 0, 3: 0, 5: 0 };
    
    const selectedActionsData = actions.filter(a => selectedActions.includes(a.id));
    return {
      1: selectedActionsData.filter(a => a.points === 1).length,
      2: selectedActionsData.filter(a => a.points === 2).length,
      3: selectedActionsData.filter(a => a.points === 3).length,
      5: selectedActionsData.filter(a => a.points === 5).length,
    };
  };

  const canSelectMore = (points: number) => {
    const counts = getSelectedCounts();
    const limits = {
      1: config.actions1,
      2: config.actions2,
      3: config.actions3,
      5: config.actionsSpecial,
    };
    return counts[points as keyof typeof counts] < limits[points as keyof typeof limits];
  };

  const getActionsWithStatus = (): ActionWithDraftStatus[] => {
    if (!actions || !activeWeek) return [];

    return actions.map((action) => {
      const isSelected = selectedActions.includes(action.id);
      const isSelectedByOpponent = draftedActions?.some(
        (da) => da.actionId === action.id && da.userId !== currentUserId
      ) || false;

      return {
        ...action,
        isSelected,
        isSelectedByOpponent,
      };
    });
  };

  const toggleAction = (actionId: string, points: number) => {
    if (userHasDrafted) return;

    setSelectedActions((prev) => {
      if (prev.includes(actionId)) {
        return prev.filter((id) => id !== actionId);
      } else if (canSelectMore(points)) {
        return [...prev, actionId];
      } else {
        toast({
          title: "Limite raggiunto",
          description: `Hai già selezionato il massimo di azioni da ${points} ${points === 5 ? 'special' : 'punti'}.`,
          variant: "destructive",
        });
      }
      return prev;
    });
  };

  const handleSaveDraft = () => {
    if (selectedActions.length === totalLimit) {
      saveDraftMutation.mutate(selectedActions);
    }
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

  if (weekLoading || actionsLoading || draftsLoading) {
    return (
      <Layout>
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </Layout>
    );
  }

  if (!activeWeek) {
    return (
      <Layout>
        <div className="text-center space-y-4">
          <Card className="p-6">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-lg font-medium text-foreground mb-2">Nessuna settimana attiva</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Inizia una nuova settimana per fare il draft delle azioni.
            </p>
            <Button
              onClick={() => newWeekMutation.mutate()}
              disabled={newWeekMutation.isPending}
              data-testid="button-new-week"
            >
              Nuova Settimana
            </Button>
          </Card>
        </div>
      </Layout>
    );
  }

  const grouped = groupedActions();
  const counts = getSelectedCounts();

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-foreground mb-2">Draft Settimanale</h2>
          <p className="text-sm text-muted-foreground">
            Settimana {activeWeek.weekNumber} • Seleziona {totalLimit} azioni
          </p>
        </div>

        {!userHasDrafted && (
          <Card className="p-4 bg-primary/5 border-primary/20">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {selectedActions.length} / {totalLimit} azioni selezionate
                  </p>
                </div>
                <Button
                  onClick={handleSaveDraft}
                  disabled={selectedActions.length !== totalLimit || saveDraftMutation.isPending}
                  data-testid="button-save-draft"
                >
                  Salva Draft
                </Button>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-primary/20">
                <div className="text-xs">
                  <span className="text-muted-foreground">+1: </span>
                  <span className="font-medium">{counts[1]}/{config.actions1}</span>
                </div>
                <div className="text-xs">
                  <span className="text-muted-foreground">+2: </span>
                  <span className="font-medium">{counts[2]}/{config.actions2}</span>
                </div>
                <div className="text-xs">
                  <span className="text-muted-foreground">+3: </span>
                  <span className="font-medium">{counts[3]}/{config.actions3}</span>
                </div>
                <div className="text-xs">
                  <span className="text-muted-foreground">Special: </span>
                  <span className="font-medium">{counts[5]}/{config.actionsSpecial}</span>
                </div>
              </div>
            </div>
          </Card>
        )}

        {userHasDrafted && (
          <Card className="p-4 bg-secondary/5 border-secondary/20">
            <p className="text-sm font-medium text-foreground text-center">
              ✓ Draft completato! Le tue azioni sono state salvate.
            </p>
          </Card>
        )}

        {Object.entries(grouped).map(([points, actions]) => {
          const pointsNum = parseInt(points);
          const limit = pointsNum === 1 ? config.actions1 : pointsNum === 2 ? config.actions2 : pointsNum === 3 ? config.actions3 : config.actionsSpecial;
          
          if (limit === 0) return null;

          return (
            <div key={points} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-foreground">
                  Azioni +{points} {points === "5" && "⭐ SPECIAL"}
                </h3>
                <Badge variant="outline" className="text-xs">
                  Limite: {limit}
                </Badge>
              </div>
              <div className="space-y-2">
                {actions.map((action) => {
                  const canSelect = !userHasDrafted && !action.isSelectedByOpponent;
                  return (
                    <Card
                      key={action.id}
                      className={`border-l-4 ${getPointColor(action.points)} cursor-pointer transition-all duration-200 ${
                        action.isSelected ? "bg-primary/5 border-primary" : ""
                      } ${!canSelect ? "opacity-50" : "hover-elevate"}`}
                      onClick={() => canSelect && toggleAction(action.id, action.points)}
                      data-testid={`draft-action-${action.id}`}
                    >
                      <div className="p-4 flex items-center gap-4 min-h-16">
                        <div className="flex-shrink-0">
                          {action.isSelected ? (
                            <CheckCircle2 className="w-6 h-6 text-primary" />
                          ) : action.isSelectedByOpponent ? (
                            <Lock className="w-6 h-6 text-muted-foreground" />
                          ) : (
                            <Circle className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base text-foreground">{action.name}</p>
                          {action.isSelectedByOpponent && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Già scelta dall'avversario
                            </p>
                          )}
                        </div>
                        <Badge className={`${getPointBadgeColor(action.points)} font-mono`}>
                          +{action.points}
                        </Badge>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="pt-4">
          <Button
            variant="outline"
            onClick={() => newWeekMutation.mutate()}
            disabled={newWeekMutation.isPending}
            className="w-full"
            data-testid="button-new-week-bottom"
          >
            <Calendar className="w-4 h-4 mr-2" />
            Inizia Nuova Settimana
          </Button>
        </div>
      </div>
    </Layout>
  );
}
