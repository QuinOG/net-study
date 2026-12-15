import React from 'react';
import { Button, ButtonLink } from '../components/foundations/Primitives';

export default class RouteErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error && !this.props.routeError) return this.props.children ?? null;
    return <section className="nq-route-state" role="alert" data-route-focus tabIndex="-1"><div className="nq-route-state__panel">
      <div className="nq-route-state__pip nq-route-state__pip--small"><img src="/pip/pip-reading.webp" width="168" height="168" alt="" /></div>
      <h1>We could not load this page</h1>
      <p>Something went wrong while opening it. Try again, or return home.</p>
      <div className="nq-route-state__actions"><Button onClick={() => this.setState({ error: null })}>Try again</Button><ButtonLink to="/" variant="secondary">Return home</ButtonLink></div>
    </div></section>;
  }
}
