import { useEffect, useState } from 'react';

export interface ChartTheme {
  series1: string;
  series2: string;
  grid: string;
  axis: string;
  text: string;
  surface: string;
}

const read = (): ChartTheme => {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    series1: v('--series-1') || '#257de0',
    series2: v('--series-2') || '#f47230',
    grid: v('--chart-grid') || '#e5e5e5',
    axis: v('--text-secondary') || '#666',
    text: v('--text-primary') || '#191919',
    surface: v('--surface-1') || '#fff',
  };
};

/** SVG attributes cannot use CSS variables, so resolve them and re-resolve when the theme flips. */
export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}
