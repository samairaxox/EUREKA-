import { Component } from 'react';

// A failed code-split download cannot be retried by re-rendering React.lazy.
export default class RouteLoadBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="eureka-loading-unavailable">
      <div role="alert"><strong>This page couldn’t open.</strong>
        <p>Check your connection and reload to try again.</p></div>
      <button type="button" onClick={() => window.location.reload()}>Reload page</button>
    </div>;
    return this.props.children;
  }
}
