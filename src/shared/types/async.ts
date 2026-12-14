/** Uniform shape of every asynchronous request state in the application. */
export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface AsyncState {
  status: AsyncStatus;
  error: string | null;
}

export const initialAsyncState: AsyncState = { status: 'idle', error: null };
