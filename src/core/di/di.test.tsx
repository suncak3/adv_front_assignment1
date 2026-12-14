import { render, screen } from '@testing-library/react';
import { createToken, DependencyProvider, provide, useInject } from '.';

const Greeting = createToken<{ text: string }>('Greeting');

function Consumer() {
  return <span>{useInject(Greeting).text}</span>;
}

describe('dependency injection', () => {
  it('resolves from the nearest provider (hierarchical override)', () => {
    const outer = [provide(Greeting, { text: 'outer' })];
    const inner = [provide(Greeting, { text: 'inner' })];
    render(
      <DependencyProvider bindings={outer}>
        <Consumer />
        <DependencyProvider bindings={inner}>
          <Consumer />
        </DependencyProvider>
      </DependencyProvider>,
    );
    expect(screen.getAllByText(/outer|inner/).map((n) => n.textContent)).toEqual(['outer', 'inner']);
  });

  it('throws a descriptive error when nothing is bound', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Consumer />)).toThrow(/No provider for Greeting/);
  });
});
