import { createContext, useContext } from "react";

export const AppState = createContext(null);
export const useApp = () => useContext(AppState);
