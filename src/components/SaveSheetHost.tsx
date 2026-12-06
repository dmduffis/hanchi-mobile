import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, View } from "react-native";

import type { FavoriteType } from "../api/collections";
import { SaveToCollectionSheet } from "./SaveToCollectionSheet";

type SaveRequest = {
  type: FavoriteType;
  targetId: string;
  onSaved?: (saved: boolean) => void;
};

type SaveSheetApi = {
  open: (request: SaveRequest) => void;
};

const SaveSheetContext = createContext<SaveSheetApi | null>(null);

/** One save-to-collection overlay at the app root — never a nested Modal. */
export function SaveSheetHost({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<SaveRequest | null>(null);
  const open = useCallback((next: SaveRequest) => setRequest(next), []);
  const value = useMemo(() => ({ open }), [open]);

  return (
    <SaveSheetContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        <SaveToCollectionSheet
          visible={request != null}
          type={request?.type ?? "community"}
          targetId={request?.targetId ?? ""}
          onClose={() => setRequest(null)}
          onSaved={(saved) => request?.onSaved?.(saved)}
        />
      </View>
    </SaveSheetContext.Provider>
  );
}

export function useSaveSheet() {
  return useContext(SaveSheetContext);
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
