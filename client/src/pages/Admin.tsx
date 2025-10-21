import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Edit2, ArrowLeft } from "lucide-react";
import type { Action, Week, WeeklyConfig } from "@shared/schema";

export default function AdminPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const urlParams = new URLSearchParams(window.location.search);
  const tabFromUrl = urlParams.get('tab') || 'config';
  
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAction, setSelectedAction] = useState<Action | null>(null);
  const [newActionName, setNewActionName] = useState("");
  const [newActionPoints, setNewActionPoints] = useState<string>("1");

  const [config1, setConfig1] = useState<string>("2");
  const [config2, setConfig2] = useState<string>("2");
  const [config3, setConfig3] = useState<string>("1");
  const [configSpecial, setConfigSpecial] = useState<string>("0");

  const { data: actions, isLoading: actionsLoading } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
  });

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

  const { data: weeklyConfig } = useQuery<WeeklyConfig>({
    queryKey: ["/api/config", activeWeek?.id],
    enabled: !!activeWeek,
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
        description: "Le impostazioni della settimana sono state aggiornate.",
      });
    },
  });

  const newWeekMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/weeks/new", {});
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/weeks"] });
      await queryClient.refetchQueries({ queryKey: ["/api/weeks/active"] });
      toast({
        title: "Nuova settimana creata!",
        description: "Ora puoi configurare i limiti del draft.",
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
        description: "La settimana è stata chiusa con successo.",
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
    // Save config as defaults even if no week is active
    // This allows admin to prepare settings before starting a week
    const weekId = activeWeek?.id || "default";

    saveConfigMutation.mutate({
      weekId,
      actions1: parseInt(config1),
      actions2: parseInt(config2),
      actions3: parseInt(config3),
      actionsSpecial: parseInt(configSpecial),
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
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const grouped = groupedActions();
  const totalConfig =
    parseInt(config1) + parseInt(config2) + parseInt(config3) + parseInt(configSpecial);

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

        <Tabs defaultValue={tabFromUrl} className="w-full">
          <TabsContent value="config" className="space-y-4 sm:space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">Gestione Draft</h2>

            <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
              <div className="text-sm font-medium text-muted-foreground">
                {activeWeek ? (
                  <span data-testid="text-week-status">Settimana {activeWeek.weekNumber} attiva</span>
                ) : (
                  <span data-testid="text-week-status">Settimana appena conclusa</span>
                )}
              </div>
              
              <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                {activeWeek ? (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => endWeekMutation.mutate()}
                      disabled={endWeekMutation.isPending}
                      data-testid="button-cancel-week"
                      className="text-xs sm:text-sm"
                    >
                      Annulla
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => endWeekMutation.mutate()}
                      disabled={endWeekMutation.isPending}
                      data-testid="button-end-week"
                      className="text-xs sm:text-sm"
                    >
                      Concludi
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="default"
                    onClick={() => newWeekMutation.mutate()}
                    disabled={newWeekMutation.isPending}
                    data-testid="button-create-week-admin"
                    className="text-xs sm:text-sm"
                  >
                    Inizia Nuova Settimana
                  </Button>
                )}
              </div>
            </div>

            <Card className={`p-3 sm:p-6 ${activeWeek ? "opacity-50" : ""}`}>
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-foreground mb-1 sm:mb-2">
                    Limiti Draft Settimanale
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Imposta il numero di azioni che ogni giocatore può scegliere per categoria
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="config-1">Azioni da 1 punto</Label>
                    <Input
                      id="config-1"
                      type="number"
                      min="0"
                      value={config1}
                      onChange={(e) => setConfig1(e.target.value)}
                      disabled={!!activeWeek}
                      data-testid="input-config-1"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="config-2">Azioni da 2 punti</Label>
                    <Input
                      id="config-2"
                      type="number"
                      min="0"
                      value={config2}
                      onChange={(e) => setConfig2(e.target.value)}
                      disabled={!!activeWeek}
                      data-testid="input-config-2"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="config-3">Azioni da 3 punti</Label>
                    <Input
                      id="config-3"
                      type="number"
                      min="0"
                      value={config3}
                      onChange={(e) => setConfig3(e.target.value)}
                      disabled={!!activeWeek}
                      data-testid="input-config-3"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="config-special">Azioni Special (+5)</Label>
                    <Input
                      id="config-special"
                      type="number"
                      min="0"
                      value={configSpecial}
                      onChange={(e) => setConfigSpecial(e.target.value)}
                      disabled={!!activeWeek}
                      data-testid="input-config-special"
                    />
                  </div>
                </div>

                {!activeWeek && (
                  <div className="pt-4 border-t flex justify-end">
                    <Button
                      onClick={handleSaveConfig}
                      disabled={saveConfigMutation.isPending}
                      data-testid="button-save-config"
                    >
                      {saveConfigMutation.isPending ? "Salvataggio..." : "Salva Configurazione"}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="actions" className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Gestisci le azioni disponibili nel gioco
              </p>
              <Button
                onClick={() => {
                  setNewActionName("");
                  setNewActionPoints("1");
                  setShowAddDialog(true);
                }}
                data-testid="button-add-action"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nuova
              </Button>
            </div>

            {Object.entries(grouped).map(([points, actions]) => (
              <div key={points} className="space-y-2">
                <h3 className="text-base sm:text-lg font-medium text-foreground">
                  Azioni +{points} {points === "5" && "⭐ SPECIAL"}
                </h3>
                <div className="space-y-2">
                  {actions.map((action: Action) => (
                    <Card key={action.id} className="p-2 sm:p-4">
                      <div className="flex items-center gap-2 sm:gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-base text-foreground break-words">{action.name}</p>
                        </div>
                        <Badge className={`${getPointBadgeColor(action.points)} font-mono text-xs flex-shrink-0`}>
                          +{action.points}
                        </Badge>
                        <div className="flex gap-1 sm:gap-2 flex-shrink-0">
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
          </TabsContent>
        </Tabs>
      </div>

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
    </div>
  );
}
