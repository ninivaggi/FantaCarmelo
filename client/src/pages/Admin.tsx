import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Layout } from "@/components/Layout";
import { Plus, Trash2, Edit2 } from "lucide-react";
import type { Action } from "@shared/schema";

export default function AdminPage() {
  const { toast } = useToast();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAction, setSelectedAction] = useState<Action | null>(null);
  const [newActionName, setNewActionName] = useState("");
  const [newActionPoints, setNewActionPoints] = useState<string>("1");

  const { data: actions, isLoading } = useQuery<Action[]>({
    queryKey: ["/api/actions"],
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

  const handleAdd = () => {
    if (newActionName.trim()) {
      console.log("Adding action:", { name: newActionName.trim(), points: parseInt(newActionPoints), rawPoints: newActionPoints });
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

  if (isLoading) {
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

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">Gestione Azioni</h2>
            <p className="text-sm text-muted-foreground">
              Aggiungi, modifica o elimina azioni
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

        {Object.entries(grouped).map(([points, actions]) => (
          <div key={points} className="space-y-2">
            <h3 className="text-lg font-medium text-foreground">
              Azioni +{points} {points === "5" && "⭐ SPECIAL"}
            </h3>
            <div className="space-y-2">
              {actions.map((action: Action) => (
                <Card key={action.id} className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-base text-foreground">{action.name}</p>
                    </div>
                    <Badge className={`${getPointBadgeColor(action.points)} font-mono`}>
                      +{action.points}
                    </Badge>
                    <div className="flex gap-2">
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
