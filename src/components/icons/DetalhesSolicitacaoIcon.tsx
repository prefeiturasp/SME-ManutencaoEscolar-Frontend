import type { SVGProps } from "react";

export function DetalhesSolicitacaoIcon(props: Readonly<SVGProps<SVGSVGElement>>) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="15 13 34 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M28 43h-2a5 5 0 0 1-5-5V23a5 5 0 0 1 5-5h11a5 5 0 0 1 5 5v4M26 25h11M26 30h4"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="37" cy="37" r="6" stroke="currentColor" strokeWidth="3" />
      <path d="m41.5 41.5 3.5 3.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
