import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  minHeight?: number;
  maxHeight?: number;
  autoGrow?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      error,
      minHeight = 84,
      maxHeight = 240,
      autoGrow = true,
      value,
      defaultValue,
      onChange,
      ...props
    },
    forwardedRef
  ) => {
    const internalRef = React.useRef<HTMLTextAreaElement | null>(null);

    // Merge forwarded ref and internal ref
    const setRefs = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        internalRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          (forwardedRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
        }
      },
      [forwardedRef]
    );

    // Auto-grow logic
    const adjustHeight = React.useCallback(() => {
      const el = internalRef.current;
      if (!el || !autoGrow) return;

      // Reset to auto so scrollHeight recalculates correctly on text deletion
      el.style.height = 'auto';

      const scrollH = el.scrollHeight;
      const targetH = Math.min(Math.max(scrollH, minHeight), maxHeight);

      el.style.height = `${targetH}px`;
      el.style.overflowY = scrollH > maxHeight ? 'auto' : 'hidden';
    }, [autoGrow, minHeight, maxHeight]);

    // Recalculate on value change
    React.useEffect(() => {
      adjustHeight();
    }, [value, defaultValue, adjustHeight]);

    // Recalculate on mount and window resize
    React.useEffect(() => {
      adjustHeight();
      window.addEventListener('resize', adjustHeight);
      return () => window.removeEventListener('resize', adjustHeight);
    }, [adjustHeight]);

    const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
      adjustHeight();
      if (props.onInput) {
        props.onInput(e);
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      adjustHeight();
      if (onChange) {
        onChange(e);
      }
    };

    return (
      <textarea
        className={cn(
          'flex w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:border-[#D94E28] focus-visible:ring-1 focus-visible:ring-[#D94E28] disabled:cursor-not-allowed disabled:opacity-50 transition-all font-sans resize-none',
          error && 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500',
          className
        )}
        style={{
          minHeight: `${minHeight}px`,
          maxHeight: `${maxHeight}px`,
          ...props.style,
        }}
        ref={setRefs}
        value={value}
        defaultValue={defaultValue}
        onInput={handleInput}
        onChange={handleChange}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea };
export default Textarea;
