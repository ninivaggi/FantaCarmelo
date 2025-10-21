import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Circle, Lock, Calendar, AlertCircle, ArrowLeft } from "lucide-react";
import type { Action, DraftedAction, Week, WeeklyConfig } from "@shared/schema";

interface ActionWithDraftStatus extends Action {
  isSelected: boolean;
  isSelectedByOpponent: boolean;
  canSelectMore: boolean;
}

export default function DraftPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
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

  const { data: weeklyConfig, isLoading: configLoading } = useQuery<WeeklyConfig>({
    queryKey: ["/api/config", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: users } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/users"],
  });

  const currentUserId = users?.find((u) => u.name === currentUser)?.id;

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
        description: `Hai completato il tuo draft.`,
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

  // Count selected actions by point value
  const getSelectedCountByPoints = () => {
    if (!actions) return { 1: 0, 2: 0, 3: 0, 5: 0 };
    
    const counts = { 1: 0, 2: 0, 3: 0, 5: 0 };
    selectedActions.forEach((actionId) => {
      const action = actions.find((a) => a.id === actionId);
      if (action) {
        counts[action.points as keyof typeof counts]++;
      }
    });
    return counts;
  };

  const selectedCounts = getSelectedCountByPoints();
  
  // Use config limits or default to 5 total
  const limits = weeklyConfig
    ? {
        1: weeklyConfig.actions1,
        2: weeklyConfig.actions2,
        3: weeklyConfig.actions3,
        5: weeklyConfig.actionsSpecial,
      }
    : { 1: 2, 2: 2, 3: 1, 5: 0 };

  const DRAFT_LIMIT = limits[1] + limits[2] + limits[3] + limits[5];

  const getActionsWithStatus = (): ActionWithDraftStatus[] => {
    if (!actions || !activeWeek) return [];

    return actions.map((action) => {
      const isSelected = selectedActions.includes(action.id);
      const isSelectedByOpponent = draftedActions?.some(
        (da) => da.actionId === action.id && da.userId !== currentUserId
      ) || false;

      // Check if user can select more actions of this point value
      const pointLimit = limits[action.points as keyof typeof limits];
      const currentCount = selectedCounts[action.points as keyof typeof selectedCounts];
      const canSelectMore = currentCount < pointLimit;

      return {
        ...action,
        isSelected,
        isSelectedByOpponent,
        canSelectMore,
      };
    });
  };

  const toggleAction = (actionId: string) => {
    if (userHasDrafted) return;

    const action = actions?.find((a) => a.id === actionId);
    if (!action) return;

    setSelectedActions((prev) => {
      if (prev.includes(actionId)) {
        // Deselecting
        return prev.filter((id) => id !== actionId);
      } else {
        // Selecting
        const pointLimit = limits[action.points as keyof typeof limits];
        const currentCount = selectedCounts[action.points as keyof typeof selectedCounts];
        
        if (currentCount >= pointLimit) {
          toast({
            title: "Limite raggiunto",
            description: `Puoi selezionare massimo ${pointLimit} azioni da +${action.points} punti.`,
            variant: "destructive",
          });
          return prev;
        }
        
        if (prev.length >= DRAFT_LIMIT) {
          toast({
            title: "Limite raggiunto",
            description: `Puoi selezionare massimo ${DRAFT_LIMIT} azioni totali.`,
            variant: "destructive",
          });
          return prev;
        }
        
        return [...prev, actionId];
      }
    });
  };

  const handleSaveDraft = () => {
    if (selectedActions.length === DRAFT_LIMIT) {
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

  if (weekLoading || actionsLoading || draftsLoading || configLoading) {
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
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!activeWeek) {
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
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground mb-1 sm:mb-2">Draft Settimanale</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Settimana {activeWeek.weekNumber} • Seleziona {DRAFT_LIMIT} azioni
          </p>
        </div>

        {!userHasDrafted && (
          <>
            {/* Selection Summary */}
            <Card className="p-3 sm:p-4 bg-primary/5 border-primary/20">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-foreground">
                      {selectedActions.length} / {DRAFT_LIMIT} azioni
                    </p>
                  </div>
                  <Button
                    onClick={handleSaveDraft}
                    disabled={selectedActions.length !== DRAFT_LIMIT || saveDraftMutation.isPending}
                    data-testid="button-save-draft"
                    size="sm"
                  >
                    Salva
                  </Button>
                </div>
                
                {/* Per-category limits */}
                <div className="flex flex-wrap gap-2">
                  {limits[1] > 0 && (
                    <Badge variant="outline" className="text-xs">
                      +1: {selectedCounts[1]}/{limits[1]}
                    </Badge>
                  )}
                  {limits[2] > 0 && (
                    <Badge variant="outline" className="text-xs">
                      +2: {selectedCounts[2]}/{limits[2]}
                    </Badge>
                  )}
                  {limits[3] > 0 && (
                    <Badge variant="outline" className="text-xs">
                      +3: {selectedCounts[3]}/{limits[3]}
                    </Badge>
                  )}
                  {limits[5] > 0 && (
                    <Badge variant="outline" className="text-xs">
                      Special: {selectedCounts[5]}/{limits[5]}
                    </Badge>
                  )}
                </div>
              </div>
            </Card>

            {DRAFT_LIMIT === 0 && (
              <Card className="p-4 bg-destructive/5 border-destructive/20">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Nessuna configurazione attiva
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      L'Admin deve configurare i limiti settimanali prima di poter fare il draft.
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </>
        )}

        {userHasDrafted && (
          <Card className="p-4 bg-secondary/5 border-secondary/20">
            <p className="text-sm font-medium text-foreground text-center">
              ✓ Draft completato! Le tue azioni sono state salvate.
            </p>
          </Card>
        )}

        {Object.entries(grouped).map(([points, pointActions]) => {
          const limit = limits[parseInt(points) as keyof typeof limits];
          if (limit === 0) return null; // Don't show categories with 0 limit
          
          return (
            <div key={points} className="space-y-2">
              <h3 className="text-base sm:text-lg font-medium text-foreground">
                Azioni +{points} {points === "5" && "⭐ SPECIAL"}
                <span className="ml-2 text-xs sm:text-sm text-muted-foreground font-normal">
                  (seleziona {limit})
                </span>
              </h3>
              <div className="space-y-2">
                {pointActions.map((action) => {
                  const canSelect = !userHasDrafted && !action.isSelectedByOpponent && (action.isSelected || action.canSelectMore);
                  return (
                    <Card
                      key={action.id}
                      className={`border-l-4 ${getPointColor(action.points)} cursor-pointer transition-all duration-200 ${
                        action.isSelected ? "bg-primary/5 border-primary" : ""
                      } ${!canSelect ? "opacity-50" : "hover-elevate"}`}
                      onClick={() => canSelect && toggleAction(action.id)}
                      data-testid={`draft-action-${action.id}`}
                    >
                      <div className="p-2 sm:p-4 flex items-center gap-2 sm:gap-4 min-h-12 sm:min-h-16">
                        <div className="flex-shrink-0">
                          {action.isSelected ? (
                            <CheckCircle2 className="w-6 h-6 text-primary" />
                          ) : action.isSelectedByOpponent ? (
                            <Lock className="w-6 h-6 text-muted-foreground" />
                          ) : !action.canSelectMore && !userHasDrafted ? (
                            <AlertCircle className="w-6 h-6 text-muted-foreground" />
                          ) : (
                            <Circle className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-base text-foreground break-words">{action.name}</p>
                          {action.isSelectedByOpponent && (
                            <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                              Già scelta dall'avversario
                            </p>
                          )}
                          {!action.canSelectMore && !action.isSelected && !action.isSelectedByOpponent && !userHasDrafted && (
                            <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                              Limite raggiunto per questa categoria
                            </p>
                          )}
                        </div>
                        <Badge className={`${getPointBadgeColor(action.points)} font-mono text-xs flex-shrink-0`}>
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
    </div>
  );
}
