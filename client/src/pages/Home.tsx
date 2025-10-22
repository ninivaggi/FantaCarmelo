import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { User, Trophy, Settings2, ListChecks, Plus, CheckCircle2, Circle, Lock, Clock } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Action, DraftedAction, Week, WeeklyConfig, CompletedAction } from "@shared/schema";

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

interface ActionWithDraftStatus extends Action {
  isSelected: boolean;
  isSelectedByOpponent: boolean;
  canSelectMore: boolean;
  selectedByUserNames: string[];
}

export default function Home() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [openDialog, setOpenDialog] = useState<string | null>(null);
  const [selectedActions, setSelectedActions] = useState<string[]>([]);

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

  const { data: totalScores } = useQuery<TotalScoreData[]>({
    queryKey: ["/api/scores/total"],
  });

  const { data: weeklyScores } = useQuery<WeeklyScoreData[]>({
    queryKey: ["/api/scores", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: actions } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
  });

  const { data: draftedActions } = useQuery<DraftedAction[]>({
    queryKey: ["/api/drafts", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: weeklyConfig } = useQuery<WeeklyConfig>({
    queryKey: ["/api/config", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const { data: defaultConfig } = useQuery<WeeklyConfig>({
    queryKey: ["/api/config", "default"],
  });

  const { data: users } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/users"],
  });

  const { data: completedActions } = useQuery<CompletedAction[]>({
    queryKey: ["/api/completed", activeWeek?.id],
    enabled: !!activeWeek,
  });

  const saveDraftMutation = useMutation({
    mutationFn: async ({ userName, actionIds }: { userName: string; actionIds: string[] }) => {
      // Set currentUser temporarily for the draft
      const prevUser = localStorage.getItem("currentUser");
      localStorage.setItem("currentUser", userName);
      const result = await apiRequest("POST", "/api/drafts", {
        weekId: activeWeek!.id,
        actionIds,
      });
      // Restore previous user
      if (prevUser) {
        localStorage.setItem("currentUser", prevUser);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", activeWeek?.id] });
      setSelectedActions([]);
      setOpenDialog(null);
      toast({
        title: "Draft salvato!",
        description: "Le azioni sono state selezionate con successo.",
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

  const confirmDraftMutation = useMutation({
    mutationFn: async (userName: string) => {
      const prevUser = localStorage.getItem("currentUser");
      localStorage.setItem("currentUser", userName);
      const result = await apiRequest("POST", "/api/drafts/confirm", {
        weekId: activeWeek!.id,
      });
      if (prevUser) {
        localStorage.setItem("currentUser", prevUser);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", activeWeek?.id] });
      toast({
        title: "Draft confermato!",
        description: "Le tue azioni sono state confermate definitivamente.",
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

  const deleteDraftMutation = useMutation({
    mutationFn: async (userName: string) => {
      const prevUser = localStorage.getItem("currentUser");
      localStorage.setItem("currentUser", userName);
      const result = await apiRequest("DELETE", "/api/drafts", {
        weekId: activeWeek!.id,
      });
      if (prevUser) {
        localStorage.setItem("currentUser", prevUser);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", activeWeek?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/completed", activeWeek?.id] });
      toast({
        title: "Draft eliminato!",
        description: "Puoi ora riselezionare le tue azioni.",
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

  const toggleCompletedMutation = useMutation({
    mutationFn: async ({ userName, actionId, isCompleted }: { userName: string; actionId: string; isCompleted: boolean }) => {
      const prevUser = localStorage.getItem("currentUser");
      localStorage.setItem("currentUser", userName);
      
      const result = isCompleted
        ? await apiRequest("DELETE", "/api/completed", {
            weekId: activeWeek!.id,
            actionId,
          })
        : await apiRequest("POST", "/api/completed", {
            weekId: activeWeek!.id,
            actionId,
          });
      
      if (prevUser) {
        localStorage.setItem("currentUser", prevUser);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/completed"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scores"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Errore",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const newWeekMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/weeks/new", {});
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/weeks"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      await queryClient.refetchQueries({ queryKey: ["/api/weeks/active"] });
      toast({
        title: "Nuova settimana creata!",
        description: "I giocatori possono ora selezionare le loro azioni.",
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

  const endWeekMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/weeks/end", {});
    },
    onSuccess: async () => {
      queryClient.setQueryData(["/api/weeks/active"], null);
      await queryClient.invalidateQueries({ queryKey: ["/api/weeks"] });
      await queryClient.refetchQueries({ queryKey: ["/api/weeks/active"] });
      toast({
        title: "Settimana conclusa!",
        description: "I punteggi sono stati salvati.",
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

  const getUserScore = (userName: string) => {
    const totalScore = totalScores?.find((s) => s.userName === userName)?.totalScore || 0;
    const weeklyScore = weeklyScores?.find((s) => s.userName === userName)?.weeklyScore || 0;
    return { totalScore, weeklyScore };
  };

  const getUserColor = (name: string) => {
    return name === "Lorenzo" 
      ? { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400", border: "border-blue-500" }
      : { bg: "bg-green-500/10", text: "text-green-600 dark:text-green-400", border: "border-green-500" };
  };

  const userHasDrafted = (userName: string) => {
    const userId = users?.find((u) => u.name === userName)?.id;
    return draftedActions?.some((da) => da.userId === userId) || false;
  };

  const isDraftConfirmed = (userName: string) => {
    if (!draftedActions || !users) return false;
    const userId = users.find((u) => u.name === userName)?.id;
    if (!userId) return false;
    
    const userDrafts = draftedActions.filter((da) => da.userId === userId);
    if (userDrafts.length === 0) return false;
    
    return userDrafts.every((da) => da.confirmed);
  };

  const openActionsDialog = (userName: string) => {
    if (userHasDrafted(userName) && isDraftConfirmed(userName)) {
      toast({
        title: "Draft già confermato",
        description: `${userName} ha già confermato il draft per questa settimana.`,
      });
      return;
    }
    
    setOpenDialog(userName);
    
    // If user already drafted, pre-select their actions for editing
    if (userHasDrafted(userName)) {
      const userId = users?.find((u) => u.name === userName)?.id;
      if (userId && draftedActions) {
        const userDraftActionIds = draftedActions
          .filter((da) => da.userId === userId)
          .map((da) => da.actionId);
        setSelectedActions(userDraftActionIds);
      }
    } else {
      setSelectedActions([]);
    }
  };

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
  
  const currentConfig = weeklyConfig || defaultConfig;
  const limits = currentConfig
    ? {
        1: currentConfig.actions1,
        2: currentConfig.actions2,
        3: currentConfig.actions3,
        5: currentConfig.actionsSpecial,
      }
    : { 1: 2, 2: 2, 3: 1, 5: 0 };

  const DRAFT_LIMIT = limits[1] + limits[2] + limits[3] + limits[5];

  const getActionsWithStatus = (): ActionWithDraftStatus[] => {
    if (!actions || !activeWeek || !openDialog) return [];

    const currentUserId = users?.find((u) => u.name === openDialog)?.id;

    return actions.map((action) => {
      const isSelected = selectedActions.includes(action.id);
      
      // Find which users have selected this action
      const selectedByUserNames: string[] = [];
      if (draftedActions && users) {
        const actionDrafts = draftedActions.filter((da) => da.actionId === action.id);
        actionDrafts.forEach((draft) => {
          const user = users.find((u) => u.id === draft.userId);
          if (user && user.name !== openDialog) {
            if (!selectedByUserNames.includes(user.name)) {
              selectedByUserNames.push(user.name);
            }
          }
        });
      }

      const isSelectedByOpponent = selectedByUserNames.length > 0;

      const pointLimit = limits[action.points as keyof typeof limits];
      const currentCount = selectedCounts[action.points as keyof typeof selectedCounts];
      const canSelectMore = currentCount < pointLimit;

      return {
        ...action,
        isSelected,
        isSelectedByOpponent,
        canSelectMore,
        selectedByUserNames,
      };
    });
  };

  const toggleAction = (actionId: string) => {
    const action = actions?.find((a) => a.id === actionId);
    if (!action) return;

    setSelectedActions((prev) => {
      if (prev.includes(actionId)) {
        return prev.filter((id) => id !== actionId);
      } else {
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

  const handleSaveDraft = async () => {
    if (!openDialog) return;
    
    // If user is editing (already has a draft), delete it first
    if (userHasDrafted(openDialog)) {
      await deleteDraftMutation.mutateAsync(openDialog);
    }
    
    // Then save the new draft
    saveDraftMutation.mutate({ userName: openDialog, actionIds: selectedActions });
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

  const getUserDraftedActions = (userName: string) => {
    if (!draftedActions || !actions) return [];
    const userId = users?.find((u) => u.name === userName)?.id;
    if (!userId) return [];
    
    const userDrafts = draftedActions.filter((da) => da.userId === userId);
    return userDrafts
      .map((draft) => actions.find((a) => a.id === draft.actionId))
      .filter((a): a is Action => a !== undefined)
      .sort((a, b) => a.points - b.points); // Sort by points (ascending: +1, +2, +3, +5)
  };

  const isActionCompleted = (userName: string, actionId: string) => {
    if (!completedActions) return false;
    const userId = users?.find((u) => u.name === userName)?.id;
    if (!userId) return false;
    return completedActions.some((ca) => ca.userId === userId && ca.actionId === actionId);
  };

  const handleToggleAction = (userName: string, actionId: string) => {
    const isCompleted = isActionCompleted(userName, actionId);
    toggleCompletedMutation.mutate({ userName, actionId, isCompleted });
  };

  const renderUserCard = (userName: string) => {
    const { totalScore, weeklyScore } = getUserScore(userName);
    const userColor = getUserColor(userName);
    const hasDrafted = userHasDrafted(userName);
    const isConfirmed = isDraftConfirmed(userName);
    const draftedActionsList = getUserDraftedActions(userName);

    return (
      <div className="flex-1 space-y-2 sm:space-y-3" key={userName}>
        <Card className={`p-2 sm:p-4 border-l-4 ${userColor.border}`} data-testid={`card-${userName.toLowerCase()}`}>
          <div className="flex items-start gap-2 sm:gap-3">
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full ${userColor.bg} flex items-center justify-center flex-shrink-0`}>
              <User className={`w-5 h-5 sm:w-6 sm:h-6 ${userColor.text}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-1 sm:mb-2 truncate" data-testid={`text-${userName.toLowerCase()}-name`}>
                {userName}
              </h2>
              <div className="space-y-0.5 sm:space-y-1">
                <div className="flex items-center gap-1 sm:gap-2">
                  <Trophy className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-xs sm:text-sm text-muted-foreground">Totale:</span>
                  <span className="text-xs sm:text-sm font-mono font-semibold text-foreground" data-testid={`text-${userName.toLowerCase()}-total`}>
                    {totalScore}
                  </span>
                </div>
                {activeWeek && (
                  <div className="flex items-center gap-1 sm:gap-2">
                    <Trophy className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-xs sm:text-sm text-muted-foreground">Settimana:</span>
                    <span className="text-xs sm:text-sm font-mono font-semibold text-foreground" data-testid={`text-${userName.toLowerCase()}-weekly`}>
                      {weeklyScore}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>
        
        {!activeWeek ? (
          <p className="text-[10px] sm:text-sm text-muted-foreground text-center leading-tight" data-testid={`text-${userName.toLowerCase()}-no-week`}>
            Nessuna settimana attiva
          </p>
        ) : (
          <>
            {!hasDrafted ? (
              <Button
                variant="outline"
                size="icon"
                className="w-full"
                onClick={() => openActionsDialog(userName)}
                data-testid={`button-${userName.toLowerCase()}-actions`}
              >
                <Plus className="w-5 h-5" />
              </Button>
            ) : isConfirmed ? (
              <Button
                variant="outline"
                size="icon"
                className="w-full"
                disabled
                data-testid={`button-${userName.toLowerCase()}-confirmed`}
              >
                <CheckCircle2 className="w-5 h-5" />
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openActionsDialog(userName)}
                  data-testid={`button-${userName.toLowerCase()}-edit`}
                >
                  Modifica
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => confirmDraftMutation.mutate(userName)}
                  disabled={confirmDraftMutation.isPending}
                  data-testid={`button-${userName.toLowerCase()}-confirm`}
                >
                  {confirmDraftMutation.isPending ? "..." : "Conferma"}
                </Button>
              </div>
            )}
            
            {hasDrafted && draftedActionsList.length > 0 && (
              <div className="space-y-1.5 sm:space-y-2" data-testid={`list-${userName.toLowerCase()}-drafted-actions`}>
                <p className="text-[10px] sm:text-xs font-medium text-muted-foreground">Azioni selezionate:</p>
                <div className="space-y-1">
                  {draftedActionsList.map((action) => {
                    const isCompleted = isActionCompleted(userName, action.id);
                    const borderClass = isCompleted ? `border-l-4 ${getPointColor(action.points)}` : '';
                    
                    return (
                      <div
                        key={action.id}
                        onClick={() => handleToggleAction(userName, action.id)}
                        className={`flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-md bg-muted/30 border border-border cursor-pointer hover-elevate active-elevate-2 transition-all ${borderClass}`}
                        data-testid={`drafted-action-${action.id}`}
                      >
                        <Badge className={`${getPointBadgeColor(action.points)} font-mono text-[10px] sm:text-xs flex-shrink-0`}>
                          +{action.points}
                        </Badge>
                        <span className="text-[10px] sm:text-xs text-foreground flex-1 break-words leading-tight">{action.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  const grouped = groupedActions();

  return (
    <div className="min-h-screen bg-background p-2 sm:p-4">
      <div className="w-full max-w-4xl mx-auto space-y-4 sm:space-y-6">
        {/* Header with title and history button */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Fanta Carmelo</h1>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/storico")}
            data-testid="button-go-to-history"
          >
            <Clock className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Storico</span>
          </Button>
        </div>

        <div className="text-center space-y-3 sm:space-y-4">
          
          <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4">
            <Button
              variant="outline"
              className="h-16 sm:h-20 flex flex-col gap-0.5 sm:gap-1 md:gap-2 px-1 sm:px-2 md:px-4"
              onClick={() => setLocation("/admin?tab=config")}
              data-testid="button-go-to-config"
            >
              <Settings2 className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
              <span className="text-[10px] sm:text-xs md:text-base leading-tight">Draft</span>
            </Button>
            
            {activeWeek ? (
              <Button
                variant="destructive"
                className="h-16 sm:h-20 flex flex-col gap-0.5 sm:gap-1 md:gap-2 px-1 sm:px-2 md:px-4"
                onClick={() => endWeekMutation.mutate()}
                disabled={endWeekMutation.isPending}
                data-testid="button-end-week-home"
              >
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
                <span className="text-[10px] sm:text-xs md:text-base leading-tight">Concludi</span>
              </Button>
            ) : (
              <Button
                variant="default"
                className="h-16 sm:h-20 flex flex-col gap-0.5 sm:gap-1 md:gap-2 px-1 sm:px-2 md:px-4"
                onClick={() => newWeekMutation.mutate()}
                disabled={newWeekMutation.isPending}
                data-testid="button-create-week-home"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
                <span className="text-[10px] sm:text-xs md:text-base leading-tight">Nuova</span>
              </Button>
            )}
            
            <Button
              variant="outline"
              className="h-16 sm:h-20 flex flex-col gap-0.5 sm:gap-1 md:gap-2 px-1 sm:px-2 md:px-4"
              onClick={() => setLocation("/admin?tab=actions")}
              data-testid="button-go-to-manage-actions"
            >
              <ListChecks className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
              <span className="text-[10px] sm:text-xs md:text-base leading-tight">Azioni</span>
            </Button>
          </div>

          {currentConfig && (
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {limits[1] > 0 && (
                <Badge className="bg-primary text-primary-foreground font-mono text-xs sm:text-sm">
                  +1: {limits[1]}
                </Badge>
              )}
              {limits[2] > 0 && (
                <Badge className="bg-secondary text-secondary-foreground font-mono text-xs sm:text-sm">
                  +2: {limits[2]}
                </Badge>
              )}
              {limits[3] > 0 && (
                <Badge className="bg-chart-3 text-white font-mono text-xs sm:text-sm">
                  +3: {limits[3]}
                </Badge>
              )}
              {limits[5] > 0 && (
                <Badge className="bg-accent text-accent-foreground font-mono text-xs sm:text-sm">
                  +5: {limits[5]}
                </Badge>
              )}
            </div>
          )}
        </div>

        <div className="border-t pt-3 sm:pt-4">
          <div className="flex flex-row gap-2 sm:gap-4 items-stretch">
            {renderUserCard("Lorenzo")}
            {renderUserCard("Stefano")}
          </div>
        </div>
      </div>

      <Dialog open={!!openDialog} onOpenChange={(open) => !open && setOpenDialog(null)}>
        <DialogContent className="max-w-[calc(100vw-1rem)] sm:max-w-2xl md:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">Seleziona Azioni per {openDialog}</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Scegli le azioni che vuoi completare questa settimana. Seleziona {DRAFT_LIMIT} azioni totali.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              <Badge variant="outline">
                +1: {selectedCounts[1]}/{limits[1]}
              </Badge>
              <Badge variant="outline">
                +2: {selectedCounts[2]}/{limits[2]}
              </Badge>
              <Badge variant="outline">
                +3: {selectedCounts[3]}/{limits[3]}
              </Badge>
              {limits[5] > 0 && (
                <Badge variant="outline">
                  ⭐ +5: {selectedCounts[5]}/{limits[5]}
                </Badge>
              )}
              <Badge variant="outline">
                Totale: {selectedActions.length}/{DRAFT_LIMIT}
              </Badge>
            </div>

            {Object.entries(grouped).map(([points, actions]) => {
              if (actions.length === 0) return null;
              
              return (
                <div key={points} className="space-y-2">
                  <h3 className="text-base sm:text-lg font-medium text-foreground">
                    Azioni +{points} {points === "5" && "⭐ SPECIAL"}
                  </h3>
                  <div className="space-y-2">
                    {actions.map((action: ActionWithDraftStatus) => {
                      const isDisabled = !action.canSelectMore && !action.isSelected;
                      return (
                        <Card
                          key={action.id}
                          className={`p-2 sm:p-4 border-l-4 ${getPointColor(action.points)} ${isDisabled ? 'opacity-50' : ''}`}
                          data-testid={`dialog-action-${action.id}`}
                        >
                          <div className="flex items-center gap-2 sm:gap-4">
                            <Checkbox
                              checked={action.isSelected}
                              disabled={isDisabled}
                              onCheckedChange={() => toggleAction(action.id)}
                              data-testid={`dialog-checkbox-${action.id}`}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-medium text-foreground text-xs sm:text-sm break-words">{action.name}</p>
                                {action.selectedByUserNames.map((userName) => (
                                  <Badge
                                    key={userName}
                                    variant="outline"
                                    className="text-[10px] sm:text-xs"
                                  >
                                    {userName}
                                  </Badge>
                                ))}
                              </div>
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(null)}>
              Annulla
            </Button>
            <Button
              onClick={handleSaveDraft}
              disabled={selectedActions.length !== DRAFT_LIMIT || saveDraftMutation.isPending}
              data-testid="button-save-draft"
            >
              {saveDraftMutation.isPending ? "Salvataggio..." : "Salva Selezioni"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
