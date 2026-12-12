import { useCallback, useState } from 'react';

/**
 * The values a form is holding, and the one way a field changes them (`specs/06`, "Data layer" 6).
 *
 * A form keeps what the visitor has typed so a refusal costs them only the correction, and every
 * field changes the same way: the field that was typed into is replaced and the rest are kept.
 * Stating that once means a form declares its fields and their first values, and says nothing about
 * how a keystroke reaches them — which is what kept two authentication screens carrying the same
 * three lines per field.
 *
 * This is what the visitor typed rather than server data, so it belongs to the screen and not to the
 * cache the hooks own.
 *
 * The values are a record of strings, but the constraint names the form's own fields instead of an
 * index signature, so a form may describe itself with an interface — which an index signature would
 * refuse, however plainly every one of that interface's fields is a string.
 */
export function useFormValues<Values extends Record<keyof Values, string>>(initial: Values) {
  const [values, setValues] = useState(initial);

  const change = useCallback((field: keyof Values, value: string) => {
    setValues((typed) => ({ ...typed, [field]: value }));
  }, []);

  return { values, change };
}
