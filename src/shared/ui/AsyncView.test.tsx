import { fireEvent, render, screen } from '@testing-library/react';
import { AsyncView } from './AsyncView';

describe('AsyncView', () => {
  it('shows a loader while loading for the first time', () => {
    render(<AsyncView status="loading" isEmpty>content</AsyncView>);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('content')).not.toBeInTheDocument();
  });

  it('keeps content visible during a background refresh', () => {
    render(<AsyncView status="loading" isEmpty={false}>content</AsyncView>);
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('renders the error with a working retry button', () => {
    const retry = vi.fn();
    render(
      <AsyncView status="failed" error="Network down" isEmpty onRetry={retry}>
        content
      </AsyncView>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Network down');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('renders the empty state', () => {
    render(<AsyncView status="succeeded" isEmpty emptyTitle="Nothing">content</AsyncView>);
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });
});
