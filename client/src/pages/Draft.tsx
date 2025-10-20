import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Layout } from "@/components/Layout";
import { CheckCircle2, Circle, Lock, Calendar } from "lucide-react";
import type { Action, DraftedAction, Week } from "@shared/schema";

const DRAFT_LIMIT = 5;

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
        description: `Hai selezionato ${DRAFT_LIMIT} azioni.`,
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

  const toggleAction = (actionId: string) => {
    if (userHasDrafted) return;

    setSelectedActions((prev) => {
      if (prev.includes(actionId)) {
        return prev.filter((id) => id !== actionId);
      } else if (prev.length < DRAFT_LIMIT) {
        return [...prev, actionId];
      }
      return prev;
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

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-foreground mb-2">Draft Settimanale</h2>
          <p className="text-sm text-muted-foreground">
            Settimana {activeWeek.weekNumber} • Seleziona {DRAFT_LIMIT} azioni
          </p>
        </div>

        {!userHasDrafted && (
          <Card className="p-4 bg-primary/5 border-primary/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {selectedActions.length} / {DRAFT_LIMIT} azioni selezionate
                </p>
              </div>
              <Button
                onClick={handleSaveDraft}
                disabled={selectedActions.length !== DRAFT_LIMIT || saveDraftMutation.isPending}
                data-testid="button-save-draft"
              >
                Salva Draft
              </Button>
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

        {Object.entries(grouped).map(([points, actions]) => (
          <div key={points} className="space-y-2">
            <h3 className="text-lg font-medium text-foreground">
              Azioni +{points} {points === "5" && "⭐ SPECIAL"}
            </h3>
            <div className="space-y-2">
              {actions.map((action) => {
                const canSelect = !userHasDrafted && !action.isSelectedByOpponent;
                return (
                  <Card
                    key={action.id}
                    className={`border-l-4 ${getPointColor(action.points)} cursor-pointer transition-all duration-200 ${
                      action.isSelected ? "bg-primary/5 border-primary" : ""
                    } ${!canSelect ? "opacity-50" : "hover-elevate"}`}
                    onClick={() => canSelect && toggleAction(action.id)}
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
        ))}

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
