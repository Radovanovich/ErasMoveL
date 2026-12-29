import { ActionCode } from "@/lib/erasmus/rules";

export interface ActionCodeColorStyle {
  code: ActionCode;
  shortLabelTr: string;
  color: string;
  softBg: string;
  border: string;
  text: string;
}

export const ACTION_CODE_COLORS: Record<ActionCode, ActionCodeColorStyle> = {
  "KA122-SCH": {
    code: "KA122-SCH",
    shortLabelTr: "Okul Hareketliliği",
    color: "#2563EB",
    softBg: "#EFF6FF",
    border: "#93C5FD",
    text: "#1E40AF",
  },
  "KA122-ADU": {
    code: "KA122-ADU",
    shortLabelTr: "Yetişkin Hareketliliği",
    color: "#EA580C",
    softBg: "#FFF7ED",
    border: "#FDBA74",
    text: "#9A3412",
  },
  "KA121-VET": {
    code: "KA121-VET",
    shortLabelTr: "Mesleki Staj",
    color: "#DC2626",
    softBg: "#FEF2F2",
    border: "#FCA5A5",
    text: "#991B1B",
  },
  "KA210-SCH": {
    code: "KA210-SCH",
    shortLabelTr: "Küçük Okul Ort.",
    color: "#0D9488",
    softBg: "#F0FDFA",
    border: "#5EEAD4",
    text: "#115E59",
  },
  "KA210-ADU": {
    code: "KA210-ADU",
    shortLabelTr: "Küçük Yetişkin Ort.",
    color: "#D97706",
    softBg: "#FFFBEB",
    border: "#FCD34D",
    text: "#92400E",
  },
  "KA210-YOU": {
    code: "KA210-YOU",
    shortLabelTr: "Gençlik Ortaklığı",
    color: "#C026D3",
    softBg: "#FDF4FF",
    border: "#F0ABFC",
    text: "#86198F",
  },
  "KA220-SCH": {
    code: "KA220-SCH",
    shortLabelTr: "İşbirliği Ortaklığı",
    color: "#7C3AED",
    softBg: "#F5F3FF",
    border: "#C4B5FD",
    text: "#5B21B6",
  },
};

export const ACTION_CODE_COLOR_LIST: ActionCodeColorStyle[] = [
  ACTION_CODE_COLORS["KA122-SCH"],
  ACTION_CODE_COLORS["KA122-ADU"],
  ACTION_CODE_COLORS["KA121-VET"],
  ACTION_CODE_COLORS["KA210-SCH"],
  ACTION_CODE_COLORS["KA210-ADU"],
  ACTION_CODE_COLORS["KA210-YOU"],
  ACTION_CODE_COLORS["KA220-SCH"],
];

export function getActionCodeColor(actionCode?: string | null): ActionCodeColorStyle {
  if (actionCode && actionCode in ACTION_CODE_COLORS) {
    return ACTION_CODE_COLORS[actionCode as ActionCode];
  }
  return ACTION_CODE_COLORS["KA122-SCH"];
}
