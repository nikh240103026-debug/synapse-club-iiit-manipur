import { Component } from 'react';

class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap py-32">
        <h1 className="h2">This page didn’t load</h1>
        <p className="mt-4 max-w-md text-muted">Check your connection, then reload to try again.</p>
        <button type="button" className="btn btn-main mt-8" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
