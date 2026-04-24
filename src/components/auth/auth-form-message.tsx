type AuthFormMessageProps = {
  type: 'error' | 'success';
  message: string;
};

export function AuthFormMessage({ type, message }: AuthFormMessageProps) {
  const classes =
    type === 'error'
      ? 'border-red-200 bg-red-50 text-red-700'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700';

  return <p className={`rounded-xl border px-3 py-3 text-sm ${classes}`}>{message}</p>;
}
