import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/Home";
import ActionsPage from "@/pages/Actions";
import DraftPage from "@/pages/Draft";
import LeaderboardPage from "@/pages/Leaderboard";
import AdminPage from "@/pages/Admin";
import UserProfilePage from "@/pages/UserProfile";
import Storico from "@/pages/Storico";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/user/:userName" component={UserProfilePage} />
      <Route path="/actions" component={ActionsPage} />
      <Route path="/draft" component={DraftPage} />
      <Route path="/leaderboard" component={LeaderboardPage} />
      <Route path="/admin" component={AdminPage} />
      <Route path="/storico" component={Storico} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
