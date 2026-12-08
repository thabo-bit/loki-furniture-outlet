import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected showroom error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6F2] text-[#1E1E1C] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full bg-[#EFECE6] border border-[#1E1E1C]/10 rounded-xl p-8 text-center">
            <p className="text-xs tracking-[0.2em] uppercase text-[#6E7F29] font-medium mb-3">
              Lokife Furniture Outlets
            </p>
            <h1 className="font-serif text-2xl font-semibold mb-3">
              We encountered a brief interruption
            </h1>
            <p className="text-sm text-[#1E1E1C]/75 mb-6 leading-relaxed">
              Please reload the page to restore your digital showroom session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5b6a21] transition-colors cursor-pointer"
            >
              Reload Showroom
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
