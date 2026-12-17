import React from 'react';

/**
 * Production Error Boundary to catch unexpected rendering errors gracefully.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card" role="alert" style={{ margin: '16px 0' }}>
          <h3>Something went wrong</h3>
          <p className="subtle">{this.state.errorMessage}</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
