import { createContext, useContext } from "react";

export const HintsContext = createContext(null);
export const useHints = () => useContext(HintsContext);
