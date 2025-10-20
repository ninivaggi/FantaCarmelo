import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Layout } from "@/components/Layout";
import { Plus, Trash2, Edit2, Settings, Info } from "lucide-react";
import type { Action, Week, WeeklyConfig } from "@shared/schema";

export default function AdminPage() {
  const { toast } = useToast();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAction, setSelectedAction] = useState<Action | null>(null);
  const [newActionName, setNewActionName] = useState("");
  const [newActionPoints, setNewActionPoints] = useState<string>("1");

  // Weekly config state
  const [configActions1, setConfigActions1] = useState(2);
  const [configActions2, setConfigActions2] = useState(2);
  const [configActions3, setConfigActions3] = useState(1);
  const [configActionsSpecial, setConfigActionsSpecial] = useState(0);

  const { data: actions, isLoading: actionsLoading } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
  });

  const { data: activeWeek, isLoading: weekLoading } = useQuery<Week>({
    queryKey: ["/api/weeks/active"],
  });

  const { data: weeklyConfig, isLoading: configLoading } = useQuery<WeeklyConfig>({
    queryKey: ["/api/config", activeWeek?.id],
    enabled: !!activeWeek,
  });

  // Set config values when data loads
  useState(() => {
    if (weeklyConfig) {
      setConfigActions1(weeklyConfig.actions1);
      setConfigActions2(weeklyConfig.actions2);
      setConfigActions3(weeklyConfig.actions3);
      setConfigActionsSpecial(weeklyConfig.actionsSpecial);
    }
  });

  const addMutation = useMutation({
    mutationFn: async (data: { name: string; points: number }) => {
      return apiRequest("POST", "/api/actions", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/actions"] });
      setShowAddDialog(false);
      setNewActionName("");
      setNewActionPoints("1");
      toast({
        title: "Azione aggiunta!",
        description: "La nuova azione è stata creata.",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; points: number }) => {
      return apiRequest("PUT", `/api/actions/${data.id}`, {
        name: data.name,
        points: data.points,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/actions"] });
      setShowEditDialog(false);
      setSelectedAction(null);
      toast({
        title: "Azione aggiornata!",
        description: "Le modifiche sono state salvate.",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/actions/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/actions"] });
      setShowDeleteDialog(false);
      setSelectedAction(null);
      toast({
        title: "Azione eliminata!",
        description: "L'azione è stata rimossa.",
      });
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: async (data: {
      weekId: string;
      actions1: number;
      actions2: number;
      actions3: number;
      actionsSpecial: number;
    }) => {
      return apiRequest("POST", "/api/config", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      toast({
        title: "Configurazione salvata!",
        description: "I limiti settimanali sono stati aggiornati.",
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

  const handleAdd = () => {
    if (newActionName.trim()) {
      addMutation.mutate({
        name: newActionName.trim(),
        points: parseInt(newActionPoints),
      });
    }
  };

  const handleEdit = () => {
    if (selectedAction && newActionName.trim()) {
      updateMutation.mutate({
        id: selectedAction.id,
        name: newActionName.trim(),
        points: parseInt(newActionPoints),
      });
    }
  };

  const handleDelete = () => {
    if (selectedAction) {
      deleteMutation.mutate(selectedAction.id);
    }
  };

  const handleSaveConfig = () => {
    if (!activeWeek) {
      toast({
        title: "Errore",
        description: "Nessuna settimana attiva",
        variant: "destructive",
      });
      return;
    }

    saveConfigMutation.mutate({
      weekId: activeWeek.id,
      actions1: configActions1,
      actions2: configActions2,
      actions3: configActions3,
      actionsSpecial: configActionsSpecial,
    });
  };

  const openEditDialog = (action: Action) => {
    setSelectedAction(action);
    setNewActionName(action.name);
    setNewActionPoints(action.points.toString());
    setShowEditDialog(true);
  };

  const openDeleteDialog = (action: Action) => {
    setSelectedAction(action);
    setShowDeleteDialog(true);
  };

  const groupedActions = () => {
    if (!actions) return {};
    return {
      1: actions.filter((a) => a.points === 1),
      2: actions.filter((a) => a.points === 2),
      3: actions.filter((a) => a.points === 3),
      5: actions.filter((a) => a.points === 5),
    };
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

  if (actionsLoading || weekLoading || configLoading) {
    return (
      <Layout>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </Layout>
    );
  }

  const grouped = groupedActions();
  const totalActions = configActions1 + configActions2 + configActions3 + configActionsSpecial;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Pannello Admin</h2>
          <p className="text-sm text-muted-foreground">
            Gestisci azioni e configura i limiti settimanali di draft
          </p>
        </div>

        {/* Weekly Configuration Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configurazione Settimana
            </CardTitle>
            <CardDescription>
              Imposta il numero di azioni che i giocatori possono draftare per categoria
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {activeWeek ? (
              <>
                {/* Current Config Display */}
                {weeklyConfig && (
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-md">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      <div className="text-sm">
                        <p className="font-medium text-foreground mb-1">
                          Configurazione attiva - Settimana {activeWeek.weekNumber}
                        </p>
                        <p className="text-muted-foreground">
                          {weeklyConfig.actions1} azioni +1 • {weeklyConfig.actions2} azioni +2 •{" "}
                          {weeklyConfig.actions3} azioni +3 •{" "}
                          {weeklyConfig.actionsSpecial} azioni special (+5)
                          <span className="ml-2 font-medium">
                            • Totale: {weeklyConfig.actions1 + weeklyConfig.actions2 + weeklyConfig.actions3 + weeklyConfig.actionsSpecial} azioni
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Config Form */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="config-actions-1">Azioni +1</Label>
                    <Input
                      id="config-actions-1"
                      type="number"
                      min="0"
                      max="10"
                      value={configActions1}
                      onChange={(e) => setConfigActions1(parseInt(e.target.value) || 0)}
                      data-testid="input-config-actions-1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="config-actions-2">Azioni +2</Label>
                    <Input
                      id="config-actions-2"
                      type="number"
                      min="0"
                      max="10"
                      value={configActions2}
                      onChange={(e) => setConfigActions2(parseInt(e.target.value) || 0)}
                      data-testid="input-config-actions-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="config-actions-3">Azioni +3</Label>
                    <Input
                      id="config-actions-3"
                      type="number"
                      min="0"
                      max="10"
                      value={configActions3}
                      onChange={(e) => setConfigActions3(parseInt(e.target.value) || 0)}
                      data-testid="input-config-actions-3"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="config-actions-special">Azioni Special (+5)</Label>
                    <Input
                      id="config-actions-special"
                      type="number"
                      min="0"
                      max="10"
                      value={configActionsSpecial}
                      onChange={(e) => setConfigActionsSpecial(parseInt(e.target.value) || 0)}
                      data-testid="input-config-actions-special"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Totale azioni per draft:</span> {totalActions}
                  </div>
                  <Button
                    onClick={handleSaveConfig}
                    disabled={saveConfigMutation.isPending || totalActions === 0}
                    data-testid="button-save-config"
                  >
                    Salva Configurazione
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <p>Nessuna settimana attiva. Crea una nuova settimana dalla pagina Draft.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Separator />

        {/* Actions Management Section */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-semibold text-foreground mb-2">Gestione Azioni</h3>
              <p className="text-sm text-muted-foreground">
                Aggiungi, modifica o elimina azioni disponibili per il draft
              </p>
            </div>
            <Button
              onClick={() => {
                setNewActionName("");
                setNewActionPoints("1");
                setShowAddDialog(true);
              }}
              data-testid="button-add-action"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nuova Azione
            </Button>
          </div>

          {Object.entries(grouped).map(([points, pointActions]) => (
            <div key={points} className="space-y-2">
              <h4 className="text-lg font-medium text-foreground">
                Azioni +{points} {points === "5" && "⭐ SPECIAL"}
                <span className="ml-2 text-sm text-muted-foreground font-normal">
                  ({pointActions.length} azioni)
                </span>
              </h4>
              <div className="space-y-2">
                {pointActions.map((action: Action) => (
                  <Card key={action.id} className="p-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-base text-foreground break-words">{action.name}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge className={`${getPointBadgeColor(action.points)} font-mono`}>
                          +{action.points}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditDialog(action)}
                          data-testid={`button-edit-${action.id}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openDeleteDialog(action)}
                          data-testid={`button-delete-${action.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aggiungi Nuova Azione</DialogTitle>
            <DialogDescription>
              Crea una nuova azione con nome e punteggio.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="action-name">Nome Azione</Label>
              <Input
                id="action-name"
                value={newActionName}
                onChange={(e) => setNewActionName(e.target.value)}
                placeholder="es. beve un bicchiere d'acqua"
                data-testid="input-action-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="action-points">Punteggio</Label>
              <Select value={newActionPoints} onValueChange={setNewActionPoints}>
                <SelectTrigger id="action-points" data-testid="select-action-points">
                  <SelectValue placeholder="Seleziona punteggio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">+1 punto</SelectItem>
                  <SelectItem value="2">+2 punti</SelectItem>
                  <SelectItem value="3">+3 punti</SelectItem>
                  <SelectItem value="5">+5 punti (SPECIAL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleAdd}
              disabled={!newActionName.trim() || addMutation.isPending}
              data-testid="button-confirm-add"
            >
              Aggiungi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Azione</DialogTitle>
            <DialogDescription>
              Aggiorna il nome o il punteggio dell'azione.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-action-name">Nome Azione</Label>
              <Input
                id="edit-action-name"
                value={newActionName}
                onChange={(e) => setNewActionName(e.target.value)}
                data-testid="input-edit-action-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-action-points">Punteggio</Label>
              <Select value={newActionPoints} onValueChange={setNewActionPoints}>
                <SelectTrigger id="edit-action-points" data-testid="select-edit-action-points">
                  <SelectValue placeholder="Seleziona punteggio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">+1 punto</SelectItem>
                  <SelectItem value="2">+2 punti</SelectItem>
                  <SelectItem value="3">+3 punti</SelectItem>
                  <SelectItem value="5">+5 punti (SPECIAL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Annulla
            </Button>
            <Button
              onClick={handleEdit}
              disabled={!newActionName.trim() || updateMutation.isPending}
              data-testid="button-confirm-edit"
            >
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Elimina Azione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare questa azione? Questa operazione non può essere annullata.
            </DialogDescription>
          </DialogHeader>
          {selectedAction && (
            <Card className="p-4 bg-muted/30">
              <p className="text-sm text-foreground">{selectedAction.name}</p>
            </Card>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Annulla
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Elimina
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
