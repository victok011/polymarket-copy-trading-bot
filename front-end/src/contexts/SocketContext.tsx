"use client";
import { createContext, ReactNode } from "react";

// Live updates for the app are delivered by polling today; this provider keeps
// the existing context contract so components can be migrated to a socket later.
const SocketContext = createContext<{ connected: boolean }>({ connected: false });

export default function SocketProvider({ children }: { children: ReactNode }) {
  return (
    <SocketContext.Provider value={{ connected: false }}>
      {children}
    </SocketContext.Provider>
  );
}
