import React from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity } from "react-native";
import { theme } from "./theme";
import { Ionicons } from "@expo/vector-icons";

type Service = {
  id: string;
  resident_name: string;
  enterprise_name: string;
  mobile: string;
  description: string;
  society: string;
  media_base64?: string;
  media_type?: string;
  products?: { name: string; price: number; size?: string; min_units?: string }[];
  payment_terms?: string[];
  qr_code_base64?: string;
  status?: string;
};

const FALLBACK = "https://images.unsplash.com/photo-1654868537177-86c35bb6b226?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODl8MHwxfHNlYXJjaHwyfHxuZWlnaGJvcmhvb2QlMjBjb21tdW5pdHklMjBsaXZpbmd8ZW58MHx8fHwxNzc2NjExMTc3fDA&ixlib=rb-4.1.0&q=85";

function badgeStyle(term: string) {
  if (term === "COD") return { bg: theme.colors.badgeCodBg, fg: theme.colors.badgeCodText };
  if (term === "Shop Visit") return { bg: theme.colors.badgeShopBg, fg: theme.colors.badgeShopText };
  return { bg: theme.colors.badgeQrBg, fg: theme.colors.badgeQrText };
}

export default function ServiceCard({
  service, onReport, onBlock, onCall, onPress, trailing,
}: {
  service: Service;
  onReport?: () => void;
  onBlock?: () => void;
  onCall?: () => void;
  onPress?: () => void;
  trailing?: React.ReactNode;
}) {
  const imgUri = service.media_base64 && service.media_base64.length > 0
    ? service.media_base64
    : FALLBACK;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.card}
      testID={`service-card-${service.id}`}
    >
      <View style={styles.mediaWrap}>
        <Image source={{ uri: imgUri }} style={styles.media} />
        <View style={styles.societyTag}>
          <Ionicons name="location-outline" size={12} color={theme.colors.textInverse} />
          <Text style={styles.societyTagText}>{service.society}</Text>
        </View>
        {service.media_type === "video" ? (
          <View style={styles.videoBadge}>
            <Ionicons name="play-circle" size={16} color={theme.colors.textInverse} />
            <Text style={styles.videoBadgeText}>Video</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.enterprise} numberOfLines={1}>{service.enterprise_name}</Text>
        <Text style={styles.owner} numberOfLines={1}>by {service.resident_name}</Text>

        <Text style={styles.desc} numberOfLines={3}>{service.description}</Text>

        {service.products && service.products.length > 0 ? (
          <View style={styles.productList}>
            {service.products.slice(0, 3).map((p, i) => (
              <View key={i} style={styles.productRow}>
                <Text style={styles.productName} numberOfLines={1}>• {p.name}</Text>
                <Text style={styles.productPrice}>
                  ₹{p.price}
                  {p.size ? `  ·  ${p.size}` : ""}
                  {p.min_units ? `  ·  min ${p.min_units}` : ""}
                </Text>
              </View>
            ))}
            {service.products.length > 3 ? (
              <Text style={styles.productMore}>+{service.products.length - 3} more</Text>
            ) : null}
          </View>
        ) : null}

        {service.payment_terms && service.payment_terms.length > 0 ? (
          <View style={styles.badgeRow}>
            {service.payment_terms.map((t) => {
              const s = badgeStyle(t);
              return (
                <View key={t} style={[styles.badge, { backgroundColor: s.bg }]}>
                  <Text style={[styles.badgeText, { color: s.fg }]}>{t}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {service.qr_code_base64 && service.qr_code_base64.length > 0 ? (
          <View style={styles.qrWrap}>
            <Text style={styles.qrLabel}>Pay via QR</Text>
            <Image source={{ uri: service.qr_code_base64 }} style={styles.qrImg} />
          </View>
        ) : null}

        <View style={styles.actions}>
          {onCall ? (
            <TouchableOpacity
              testID={`call-${service.id}`}
              style={styles.callBtn}
              onPress={onCall}
            >
              <Ionicons name="call-outline" size={14} color={theme.colors.textInverse} />
              <Text style={styles.callBtnText}>{service.mobile}</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.mobile}>
              <Ionicons name="call-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.mobileText}>{service.mobile}</Text>
            </View>
          )}

          {onReport ? (
            <TouchableOpacity
              testID={`report-${service.id}`}
              style={styles.reportBtn}
              onPress={onReport}
            >
              <Ionicons name="flag-outline" size={14} color={theme.colors.dangerText} />
              <Text style={styles.reportBtnText}>Report</Text>
            </TouchableOpacity>
          ) : null}

          {onBlock ? (
            <TouchableOpacity
              testID={`block-${service.id}`}
              style={styles.blockBtn}
              onPress={onBlock}
            >
              <Ionicons name="ban-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.blockBtnText}>Block</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {trailing}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    marginBottom: theme.spacing.md,
    overflow: "hidden",
    shadowColor: theme.colors.primary,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  mediaWrap: { position: "relative", width: "100%", height: 180, backgroundColor: theme.colors.bgAlt },
  media: { width: "100%", height: "100%" },
  societyTag: {
    position: "absolute", top: 10, left: 10,
    flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(27, 48, 37, 0.85)",
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: theme.radius.full, gap: 4,
  },
  societyTagText: { color: theme.colors.textInverse, fontSize: 11, fontWeight: "600" },
  videoBadge: {
    position: "absolute", top: 10, right: 10,
    flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(200, 90, 64, 0.9)",
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: theme.radius.full, gap: 4,
  },
  videoBadgeText: { color: theme.colors.textInverse, fontSize: 11, fontWeight: "600" },
  body: { padding: theme.spacing.md },
  enterprise: { fontSize: 18, fontWeight: "700", color: theme.colors.text },
  owner: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  desc: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 10, lineHeight: 18 },
  productList: {
    marginTop: 12, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  productRow: { marginBottom: 4 },
  productName: { fontSize: 13, color: theme.colors.text, fontWeight: "600" },
  productPrice: { fontSize: 12, color: theme.colors.textSecondary, marginLeft: 10 },
  productMore: { fontSize: 12, color: theme.colors.primary, fontWeight: "600", marginTop: 2 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: theme.radius.full },
  badgeText: { fontSize: 11, fontWeight: "700" },
  qrWrap: { marginTop: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  qrLabel: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: "600" },
  qrImg: { width: 56, height: 56, borderRadius: theme.radius.sm, backgroundColor: theme.colors.bgAlt },
  actions: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginTop: 14, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  mobile: { flexDirection: "row", alignItems: "center", gap: 6 },
  mobileText: { fontSize: 13, color: theme.colors.primary, fontWeight: "700" },
  callBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  callBtnText: { fontSize: 12, color: theme.colors.textInverse, fontWeight: "700" },
  reportBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: theme.colors.dangerBg,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  reportBtnText: { fontSize: 12, color: theme.colors.dangerText, fontWeight: "700" },
  blockBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: theme.colors.bgAlt,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  blockBtnText: { fontSize: 12, color: theme.colors.textSecondary, fontWeight: "700" },
});
