import React from 'react';
import { useForm, useFormContext, FormProvider as RHFProvider, UseFormReturn, FieldValues, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ZodSchema } from 'zod';
import clsx from 'clsx';

interface FormProviderProps<TFieldValues extends FieldValues> {
  schema: ZodSchema<TFieldValues>;
  onSubmit: SubmitHandler<TFieldValues>;
  children: (methods: UseFormReturn<TFieldValues>) => React.ReactNode;
  defaultValues?: Partial<TFieldValues>;
  className?: string;
}

export function FormProvider<TFieldValues extends FieldValues>({ 
  schema, 
  onSubmit, 
  children, 
  defaultValues, 
  className 
}: FormProviderProps<TFieldValues>) {
  const methods = useForm<TFieldValues>({
    resolver: zodResolver(schema as any) as any,
    defaultValues: defaultValues as any,
  });

  return (
    <RHFProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className={className}>
        {children(methods)}
      </form>
    </RHFProvider>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ name, label, helperText, className, ...props }, ref) => {
  const { register, formState: { errors } } = useFormContext();
  const error = errors[name]?.message as string;

  return (
    <div className="mb-4">
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>
      <input
        {...register(name)}
        id={name}
        className={clsx(
          "w-full px-3 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-white",
          error ? "border-red-500 focus:ring-red-500/20 focus:border-red-500" : "border-gray-300 dark:border-gray-700",
          className
        )}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{helperText}</p>
      ) : null}
    </div>
  );
});
Input.displayName = 'Input';

