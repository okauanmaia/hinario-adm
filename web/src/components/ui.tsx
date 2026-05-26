// Minimal Tailwind primitives for forms. Not shadcn — we don't need its weight yet.

import { type InputHTMLAttributes, type ButtonHTMLAttributes, type LabelHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, forwardRef } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = "", ...props }, ref) {
    return (
      <input
        ref={ref}
        className={
          "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base " +
          "outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent " +
          "placeholder:text-zinc-400 " +
          className
        }
        {...props}
      />
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className = "", ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={
          "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base " +
          "outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent " +
          "placeholder:text-zinc-400 " +
          className
        }
        {...props}
      />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = "", children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={
          "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base " +
          "outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent " +
          className
        }
        {...props}
      >
        {children}
      </select>
    );
  },
);

export function Label({ className = "", ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={"block text-sm font-medium text-zinc-700 mb-1 " + className}
      {...props}
    />
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

export function Button({ className = "", variant = "primary", ...props }: ButtonProps) {
  const base =
    "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium " +
    "transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const v = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-50",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100",
  }[variant];
  return <button className={`${base} ${v} ${className}`} {...props} />;
}

export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {children}
    </div>
  );
}

export function FormSuccess({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
      {children}
    </div>
  );
}
