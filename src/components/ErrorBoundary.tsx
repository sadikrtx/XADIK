import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught an error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0F14] px-5 text-center text-[#F4F1EA]">
          <div className="max-w-md rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8">
            <h1 className="font-display inline-flex items-baseline font-extrabold uppercase leading-none tracking-[0.04em]">
              <span className="brand-x-glossy text-[30px]">X</span>
              <span className="brand-ivory-metallic text-[24px]">ADIK</span>
            </h1>
            <p className="mt-3 text-[15px] text-[#9AA7B0]">
              Something went wrong while loading this page. Please refresh to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-gradient-accent mt-6 inline-flex cursor-pointer items-center justify-center rounded-[14px] px-5 py-2.5 text-[14px] font-semibold text-[#0B0F14]"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
