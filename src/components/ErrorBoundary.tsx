import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * Prevent an unexpected render or lazy-module error from leaving students
 * with a blank screen. This does not replace handling errors in async actions.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Gate Companion] UI render error", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-shell">
          <section className="auth-panel" role="alert" aria-live="assertive">
            <span className="eyebrow">RECOVERY</span>
            <h1>We couldn't load this screen.</h1>
            <p className="setup-copy">
              Your previously saved study records remain in your account. If you
              were in the middle of an unsaved action, check its status after
              reloading.
            </p>
            <button className="primary-button" type="button" onClick={() => window.location.reload()}>
              Reload Gate Companion
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
