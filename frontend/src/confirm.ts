import { Alert, Platform } from "react-native";

/**
 * Cross-platform confirmation. On web, Alert.alert with multi-button config
 * doesn't reliably fire onPress handlers, so we fall back to window.confirm.
 */
export function confirmAsync(
  title: string,
  message: string,
  confirmLabel: string = "Confirm",
  destructive: boolean = false
): Promise<boolean> {
  if (Platform.OS === "web") {
    const ok = typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`);
    return Promise.resolve(!!ok);
  }
  return new Promise<boolean>((resolve) => {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      {
        text: confirmLabel,
        style: destructive ? "destructive" : "default",
        onPress: () => resolve(true),
      },
    ]);
  });
}
