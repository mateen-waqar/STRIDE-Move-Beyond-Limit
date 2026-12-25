import logo from '../assets/stride-logo.svg';

// The artwork is white. On light backgrounds, tone="dark" renders it in black.
export default function Logo({ tone = 'light', className = 'h-11' }) {
  return (
    <img
      src={logo}
      alt="STRIDE"
      width="922"
      height="458"
      className={`w-auto ${tone === 'dark' ? 'brightness-0' : ''} ${className}`}
    />
  );
}
