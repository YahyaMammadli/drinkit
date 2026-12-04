"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
/** true после гидратации на клиенте, false на сервере и при первом рендере. */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
