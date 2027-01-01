import type { ReactNode } from "react";

interface Props {
  number: number;
  title: string;
  help: string;
  children: ReactNode;
}

export function Step({ number, title, help, children }: Props) {
  const headingId = `step-${number}`;
  return (
    <section className="step" aria-labelledby={headingId}>
      <h2 id={headingId}>
        <span className="step-number">{number}</span>
        {title}
      </h2>
      <div className="step-body">
        <p>{help}</p>
        {children}
      </div>
    </section>
  );
}
