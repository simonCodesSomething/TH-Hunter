import { StyleSheet } from "react-native";

export const affiliateLinksStyles = StyleSheet.create({
  container: {
    width: "100%",
    flexShrink: 0,
    marginTop: 8,
    marginBottom: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#46464A",
    gap: 6,
  },
  button: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#FBBF24",
    borderRadius: 8,
    backgroundColor: "#101010",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonPressed: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "center",
  },
  disclosure: {
    color: "#E0E0E0",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
});
