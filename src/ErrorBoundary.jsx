import { Component } from 'react';
import { ArrowLeft, CircleAlert } from 'lucide-react';

export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('App rendering failed:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="error-boundary" role="alert">
        <div className="error-icon"><CircleAlert size={23} /></div>
        <p className="error-kicker">SOMETHING WENT WRONG</p>
        <h1>This view needs a fresh start.</h1>
        <p>Return to your task board and keep going from there.</p>
        <a className="primary-button" href="/"><ArrowLeft size={16} /> Back to tasks</a>
      </main>
    );
  }
}
