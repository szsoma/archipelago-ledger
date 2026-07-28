import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="m-4">
          <p>Something went wrong showing this screen.</p>
          <button
            type="button"
            className="ledger-btn"
            onClick={() => this.setState({ hasError: false })}
          >
            <span className="ledger-btn-text">Try again</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
