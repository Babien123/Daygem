import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="page">
      <EmptyState
        title="Nothing here"
        body="This page does not exist, or the game is still in development."
        action={
          <Button href="/" variant="secondary">
            Back home
          </Button>
        }
      />
    </div>
  );
}
