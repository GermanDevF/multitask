const PENDING_NAME_KEY = "debts:pendingSignUpName";

/**
 * El registro solo acepta email y contraseña; el nombre se guarda en el
 * navegador hasta que el usuario valida su email desde el enlace.
 */
export const savePendingName = (name: string) => {
  window.localStorage.setItem(PENDING_NAME_KEY, name);
};

export const takePendingName = (): string | null => {
  const name = window.localStorage.getItem(PENDING_NAME_KEY);
  window.localStorage.removeItem(PENDING_NAME_KEY);
  return name;
};
