// Keeps one broken screen from blanking the whole app (a render error in React unmounts everything).
import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Screen crashed", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex flex-col items-center gap-3 px-8 pt-24 text-center">
        <p className="text-base font-semibold text-ink">This screen hit a problem.</p>
        <p className="text-sm text-muted">Your archive is safe. Try again, or switch to another tab.</p>
        <button
          type="button"
          className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cta-text"
          onClick={() => {
            this.setState({ failed: false });
            this.props.onReset?.();
          }}
        >
          Try again
        </button>
      </div>
    );
  }
}
