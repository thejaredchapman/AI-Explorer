import 'react';

declare module 'react' {
  // Allow CSS custom properties (e.g. '--accent') in style props.
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
