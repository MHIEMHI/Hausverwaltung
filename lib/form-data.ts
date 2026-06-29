export function getRequiredString(formData: FormData, name: string): string {
  const value = formData.get(name);

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${name} is required`);
  }

  return value.trim();
}

export function getOptionalString(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);

  if (typeof value !== 'string' || !value.trim()) {
    return undefined;
  }

  return value.trim();
}
