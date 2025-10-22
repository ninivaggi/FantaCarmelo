import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ArrowLeft, Trash2, CheckCircle2, XCircle, Calendar } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Action, DraftedAction, Week, CompletedAction } from "@shared/schema";

interface UserScore {
  userId: string;
  userName: string;
  score: number;
}

export default function Storico() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [weekToDelete, setWeekToDelete] = useState<string | null>(null);

  const { data: historyWeeks, isLoading: isLoadingWeeks } = useQuery<Week[]>({
    queryKey: ["/api/weeks/history"],
  });

  const { data: actions } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
  });

  const { data: users } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ["/api/users"],
  });

  const deleteWeekMutation = useMutation({
    mutationFn: async (weekId: string) => {
      return await apiRequest("DELETE", `/api/weeks/${weekId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/weeks/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scores/total"] });
      toast({
        title: "Settimana eliminata",
        description: "La settimana è stata rimossa dallo storico e i punteggi sono stati aggiornati.",
      });
      setWeekToDelete(null);
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile eliminare la settimana.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteWeek = (weekId: string) => {
    setWeekToDelete(weekId);
  };

  const confirmDelete = () => {
    if (weekToDelete) {
      deleteWeekMutation.mutate(weekToDelete);
    }
  };

  // Component for a single week in history
  function WeekCard({ week }: { week: Week }) {
    const { data: draftedActions } = useQuery<DraftedAction[]>({
      queryKey: ["/api/drafts", week.id],
    });

    const { data: completedActions } = useQuery<CompletedAction[]>({
      queryKey: ["/api/completed", week.id],
    });

    // Calculate scores for this week
    const userScores: UserScore[] = (users || []).map((user) => {
      const userDrafted = (draftedActions || []).filter((da) => da.userId === user.id);
      const userCompleted = (completedActions || []).filter((ca) => ca.userId === user.id);

      const score = userCompleted.reduce((sum, ca) => {
        const action = actions?.find((a) => a.id === ca.actionId);
        return sum + (action?.points || 0);
      }, 0);

      return {
        userId: user.id,
        userName: user.name,
        score,
      };
    });

    const weekDate = new Date(week.startDate).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    return (
      <Card className="mb-4 sm:mb-6" data-testid={`card-week-${week.id}`}>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3 sm:pb-4 px-3 sm:px-6 pt-4 sm:pt-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
            <div className="min-w-0">
              <CardTitle className="text-base sm:text-xl truncate">Settimana {week.weekNumber}</CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">{weekDate}</p>
            </div>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => handleDeleteWeek(week.id)}
            data-testid={`button-delete-week-${week.id}`}
            className="flex-shrink-0"
          >
            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" />
            <span className="hidden sm:inline">Elimina</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* User scores and actions */}
          <div className="grid grid-cols-2 gap-2 sm:gap-4">
            {userScores.map((userScore) => {
              const userDrafted = (draftedActions || []).filter((da) => da.userId === userScore.userId);
              const userCompleted = (completedActions || []).filter((ca) => ca.userId === userScore.userId);

              // Sort drafted actions by points (ascending)
              const sortedDrafts = [...userDrafted].sort((a, b) => {
                const actionA = actions?.find((act) => act.id === a.actionId);
                const actionB = actions?.find((act) => act.id === b.actionId);
                return (actionA?.points || 0) - (actionB?.points || 0);
              });

              return (
                <Card key={userScore.userId} data-testid={`card-user-${userScore.userId}-week-${week.id}`} className="overflow-hidden">
                  <CardHeader className="pb-2 sm:pb-3 px-2 sm:px-6 pt-3 sm:pt-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-0">
                      <CardTitle className="text-sm sm:text-lg truncate">{userScore.userName}</CardTitle>
                      <Badge variant="secondary" className="text-xs sm:text-base font-mono w-fit">
                        {userScore.score} pts
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
                    <div className="space-y-1 sm:space-y-2">
                      {sortedDrafts.map((draft) => {
                        const action = actions?.find((a) => a.id === draft.actionId);
                        const isCompleted = userCompleted.some((ca) => ca.actionId === draft.actionId);
                        
                        if (!action) return null;

                        const borderColor = isCompleted
                          ? action.points === 1
                            ? "border-l-primary"
                            : action.points === 2
                            ? "border-l-secondary"
                            : action.points === 3
                            ? "border-l-chart-3"
                            : "border-l-accent"
                          : "";

                        return (
                          <div
                            key={draft.id}
                            className={`flex items-start gap-1 sm:gap-2 p-1.5 sm:p-2 rounded border-l-4 ${borderColor || "border-l-transparent"} bg-muted/50`}
                            data-testid={`action-${draft.actionId}-user-${userScore.userId}`}
                          >
                            <div className="flex-shrink-0 mt-0.5">
                              {isCompleted ? (
                                <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-secondary" />
                              ) : (
                                <XCircle className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] sm:text-sm leading-tight break-words">{action.name}</p>
                              <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5">
                                {isCompleted ? "Avvenuta" : "Non avvenuta"} • +{action.points}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-h-screen bg-background p-2 sm:p-4 md:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="mb-3 sm:mb-4"
            data-testid="button-back-home"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Torna alla Home</span>
            <span className="sm:hidden">Home</span>
          </Button>
          <h1 className="text-2xl sm:text-3xl font-bold">Storico Settimane</h1>
          <p className="text-xs sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Visualizza tutte le settimane concluse con punteggi e azioni
          </p>
        </div>

        {/* Loading state */}
        {isLoadingWeeks && (
          <div className="text-center py-12" data-testid="loading-history">
            <p className="text-muted-foreground">Caricamento storico...</p>
          </div>
        )}

        {/* Empty state */}
        {!isLoadingWeeks && (!historyWeeks || historyWeeks.length === 0) && (
          <Card className="p-12 text-center" data-testid="empty-history">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Nessuna settimana conclusa</h2>
            <p className="text-muted-foreground">
              Le settimane concluse appariranno qui con tutti i dettagli
            </p>
          </Card>
        )}

        {/* History list */}
        {!isLoadingWeeks && historyWeeks && historyWeeks.length > 0 && (
          <div data-testid="history-list">
            {historyWeeks
              .sort((a, b) => b.weekNumber - a.weekNumber)
              .map((week) => (
                <WeekCard key={week.id} week={week} />
              ))}
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!weekToDelete} onOpenChange={(open) => !open && setWeekToDelete(null)}>
        <AlertDialogContent data-testid="dialog-confirm-delete">
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma eliminazione</AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare questa settimana dallo storico? 
              I punteggi di questa settimana verranno sottratti dai totali degli utenti.
              Questa azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
