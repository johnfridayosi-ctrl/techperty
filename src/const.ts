export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

export const openAuthModal = (mode: "signin" | "signup" = "signin") => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("open-auth-modal", { detail: { mode } }));
  }
};

export const startLogin = (roleOrMode?: any) => {
  const mode = roleOrMode === "signup" ? "signup" : "signin";
  openAuthModal(mode);
};

export const startSignUp = () => {
  openAuthModal("signup");
};
