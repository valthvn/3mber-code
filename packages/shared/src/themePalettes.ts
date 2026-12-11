export const BUILT_IN_THEME_IDS = ["t3-chat", "grove", "ocean", "ember", "iris", "ember-nyx"] as const;

export const MOBILE_DEFAULT_THEME_ID = "t3-code";

export const MOBILE_THEME_IDS = [MOBILE_DEFAULT_THEME_ID, ...BUILT_IN_THEME_IDS] as const;

/** Reserve appearance keywords, built-ins, and legacy aliases so custom themes cannot capture stored preferences. */
export const RESERVED_THEME_IDS: ReadonlySet<string> = new Set([
  "system",
  "light",
  "dark",
  ...BUILT_IN_THEME_IDS,
  "t3-chat-dark",
  "t3-grove",
  "t3-ocean",
  "t3-ember",
  "t3-iris",
]);

/** The mobile default id is valid in saved themes but cannot be published because web/desktop cannot resolve it. */
export const UNPUBLISHABLE_THEME_IDS: ReadonlySet<string> = new Set([
  ...RESERVED_THEME_IDS,
  MOBILE_DEFAULT_THEME_ID,
]);

export type BuiltInThemeId = (typeof BUILT_IN_THEME_IDS)[number];
export type MobileThemeId = (typeof MOBILE_THEME_IDS)[number];
export type ThemeAppearance = "light" | "dark";

export const THEME_COLOR_ROLES = [
  "canvas",
  "chrome",
  "toolbar",
  "toolbarForeground",
  "toolbarBorder",
  "toolbarControl",
  "toolbarControlForeground",
  "toolbarControlHover",
  "surface",
  "surfaceRaised",
  "surfaceOverlay",
  "text",
  "textMuted",
  "border",
  "input",
  "focus",
  "accent",
  "accentForeground",
  "secondary",
  "secondaryForeground",
  "muted",
  "mutedForeground",
  "placeholder",
  "secondaryLabel",
  "iconMuted",
  "error",
  "errorForeground",
  "errorSurface",
  "warning",
  "warningForeground",
  "warningSurface",
  "update",
  "updateForeground",
  "updateSurface",
  "accentSurface",
  "accentSurfaceForeground",
  "messageSurface",
  "messageForeground",
  "messageAction",
  "messageActionForeground",
  "messageActionHover",
  "codeBackground",
  "codeForeground",
  "searchMatchBackground",
  "searchMatchForeground",
  "searchMatchActiveBackground",
  "searchMatchActiveForeground",
  "sidebar",
  "sidebarForeground",
  "sidebarMutedForeground",
  "sidebarControlSurface",
  "sidebarRowHover",
  "sidebarRowActive",
  "sidebarRowSelected",
  "sidebarBorder",
  "terminalBackground",
  "terminalForeground",
  "terminalCursor",
  "terminalSelection",
  "terminalScrollbar",
  "terminalScrollbarHover",
] as const;

export type ThemeColorRole = (typeof THEME_COLOR_ROLES)[number];
export type ThemeColors = Readonly<Record<ThemeColorRole, string>>;
export type ThemeVariants = Readonly<Partial<Record<ThemeAppearance, ThemeColors>>>;
/** Code colors by Highlights token type, such as `keyword`; `foreground` is unscoped code. */
export type ThemeSyntax = Readonly<
  Record<
    string,
    Readonly<{ color?: string; font_style?: "italic" | "normal"; font_weight?: 400 | 700 }>
  >
>;
export type ThemeDefinition = Readonly<{
  id: string;
  label: string;
  appearance: ThemeAppearance;
  colors: ThemeColors;
  variants?: ThemeVariants;
  syntax?: Readonly<Partial<Record<ThemeAppearance, ThemeSyntax>>>;
  collection?: Readonly<{ id: string; label: string }>;
  sidebarArtwork?: boolean;
  managed?: boolean;
  /** Custom styles for web and desktop. */
  css?: string;
}>;

export const T3_CODE_LIGHT_THEME_COLORS: ThemeColors = {
  searchMatchBackground: "#ffde8b",
  searchMatchForeground: "#21180a",
  searchMatchActiveBackground: "#eea52b",
  searchMatchActiveForeground: "#21180a",
  canvas: "#fcfcfc",
  chrome: "#fcfcfc",
  toolbar: "#fcfcfc",
  toolbarForeground: "#27272a",
  toolbarBorder: "#e4e4e7",
  toolbarControl: "#ffffff",
  toolbarControlForeground: "#27272a",
  toolbarControlHover: "#f4f4f5",
  surface: "#ffffff",
  surfaceRaised: "#fcfcfc",
  surfaceOverlay: "#ffffff",
  text: "#27272a",
  textMuted: "#71717b",
  border: "#e4e4e7",
  input: "#d4d4d8",
  focus: "#1b4ed8",
  accent: "#1b4ed8",
  accentForeground: "#ffffff",
  secondary: "#fafafa",
  secondaryForeground: "#27272a",
  muted: "#fafafa",
  mutedForeground: "#71717b",
  placeholder: "#71717b",
  secondaryLabel: "#71717b",
  iconMuted: "#71717b",
  error: "#fb2c36",
  errorForeground: "#c10007",
  errorSurface: "#fcebec",
  warning: "#fe9a00",
  warningForeground: "#bb4d00",
  warningSurface: "#fcf4e8",
  update: "#1b4ed8",
  updateForeground: "#1b4ed8",
  updateSurface: "#e0e6f7",
  accentSurface: "#f4f4f5",
  accentSurfaceForeground: "#18181b",
  messageSurface: "#f4f4f5",
  messageForeground: "#27272a",
  messageAction: "#1b4ed8",
  messageActionForeground: "#ffffff",
  messageActionHover: "#3160db",
  codeBackground: "#ffffff",
  codeForeground: "#27272a",
  sidebar: "#fafafa",
  sidebarForeground: "#27272a",
  sidebarMutedForeground: "#71717b",
  sidebarControlSurface: "#f4f4f5",
  sidebarRowHover: "#fcfcfc",
  sidebarRowActive: "#ffffff",
  sidebarRowSelected: "#ffffff",
  sidebarBorder: "#e4e4e7",
  terminalBackground: "#fcfcfc",
  terminalForeground: "#27272a",
  terminalCursor: "#26384e",
  terminalSelection: "#d0d6dd",
  terminalScrollbar: "#d6d6d6",
  terminalScrollbarHover: "#bdbdbd",
};

export const T3_CODE_DARK_THEME_COLORS: ThemeColors = {
  searchMatchBackground: "#8c6c1f",
  searchMatchForeground: "#f5f5f5",
  searchMatchActiveBackground: "#eea52b",
  searchMatchActiveForeground: "#21180a",
  canvas: "#0a0a0a",
  chrome: "#0a0a0a",
  toolbar: "#0a0a0a",
  toolbarForeground: "#f5f5f5",
  toolbarBorder: "#191919",
  toolbarControl: "#111111",
  toolbarControlForeground: "#f5f5f5",
  toolbarControlHover: "#141414",
  surface: "#111111",
  surfaceRaised: "#111111",
  surfaceOverlay: "#111111",
  text: "#f5f5f5",
  textMuted: "#818181",
  border: "#191919",
  input: "#1e1e1e",
  focus: "#346bf1",
  accent: "#346bf1",
  accentForeground: "#ffffff",
  secondary: "#111111",
  secondaryForeground: "#f5f5f5",
  muted: "#111111",
  mutedForeground: "#818181",
  placeholder: "#818181",
  secondaryLabel: "#818181",
  iconMuted: "#818181",
  error: "#fb414a",
  errorForeground: "#ff6467",
  errorSurface: "#301214",
  warning: "#fe9a00",
  warningForeground: "#ffb900",
  warningSurface: "#312108",
  update: "#346bf1",
  updateForeground: "#51a2ff",
  updateSurface: "#121b34",
  accentSurface: "#141414",
  accentSurfaceForeground: "#f5f5f5",
  messageSurface: "#141414",
  messageForeground: "#f5f5f5",
  messageAction: "#346bf1",
  messageActionForeground: "#ffffff",
  messageActionHover: "#3061d9",
  codeBackground: "#111111",
  codeForeground: "#f5f5f5",
  sidebar: "#000000",
  sidebarForeground: "#f1f3f7",
  sidebarMutedForeground: "#a3a3a3",
  sidebarControlSurface: "#0a0a0a",
  sidebarRowHover: "#131313",
  sidebarRowActive: "#1a1b1b",
  sidebarRowSelected: "#111111",
  sidebarBorder: "#141414",
  terminalBackground: "#0a0a0a",
  terminalForeground: "#f5f5f5",
  terminalCursor: "#b4cbff",
  terminalSelection: "#343a47",
  terminalScrollbar: "#222222",
  terminalScrollbarHover: "#363636",
};

export const T3_CHAT_THEME: ThemeDefinition = {
  id: "t3-chat",
  label: "T3 Chat",
  appearance: "light",
  colors: {
    canvas: "oklch(0.982446 0.010114 325.653)",
    chrome: "oklch(0.982446 0.010114 325.653)",
    toolbar: "oklch(0.982446 0.010114 325.653)",
    toolbarForeground: "oklch(0.325698 0.116116 325.037)",
    toolbarBorder: "oklch(0.856784 0.082879 328.911)",
    toolbarControl: "oklch(0.939552 0.024286 321.664)",
    toolbarControlForeground: "oklch(0.325698 0.116116 325.037)",
    toolbarControlHover: "oklch(0.884525 0.041658 337.177)",
    surface: "oklch(0.971835 0.012884 321.894)",
    surfaceRaised: "oklch(0.988235 0.005049 325.615)",
    surfaceOverlay: "oklch(1 0 0)",
    text: "oklch(0.325698 0.116116 325.037)",
    textMuted: "oklch(0.494754 0.190937 354.544)",
    border: "oklch(0.923531 0.021247 328.096)",
    input: "oklch(0.851713 0.055822 336.6)",
    focus: "oklch(0.591646 0.217985 0.584)",
    accent: "oklch(0.591646 0.217985 0.584)",
    accentForeground: "oklch(1 0 0)",
    secondary: "oklch(0.869588 0.06751 334.899)",
    secondaryForeground: "oklch(0.444777 0.134061 324.799)",
    muted: "oklch(0.802407 0.090963 345.892)",
    mutedForeground: "oklch(0.428932 0.163929 354.332)",
    placeholder: "oklch(0.549927 0.090215 323.149)",
    secondaryLabel: "oklch(0.494754 0.190937 354.544)",
    iconMuted: "oklch(0.494754 0.190937 354.544)",
    error: "oklch(0.627117 0.248974 7.734)",
    errorForeground: "oklch(0.458704 0.169677 3.815)",
    errorSurface: "oklch(0.942787 0.032076 344.963)",
    warning: "oklch(0.76859 0.164659 70.08)",
    warningForeground: "oklch(0.54612 0.143036 48.949)",
    warningSurface: "oklch(0.962901 0.015297 48.56)",
    update: "oklch(0.591646 0.217985 0.584)",
    updateForeground: "oklch(0.494754 0.190937 354.544)",
    updateSurface: "oklch(0.930264 0.036194 341.45)",
    accentSurface: "oklch(0.939552 0.024286 321.664)",
    accentSurfaceForeground: "oklch(0.396296 0.025134 285.196)",
    messageSurface: "oklch(0.926746 0.037898 332.6)",
    messageForeground: "oklch(0.354591 0.093575 307.568)",
    messageAction: "oklch(0.591646 0.217985 0.584)",
    messageActionForeground: "oklch(1 0 0)",
    messageActionHover: "oklch(0.539042 0.197866 0.305)",
    codeBackground: "oklch(0.953855 0.019695 315.668)",
    codeForeground: "oklch(0.445128 0.13005 307.026)",
    searchMatchBackground: "oklch(0.915 0.11 85)",
    searchMatchForeground: "oklch(0.216164 0.028283 77.423)",
    searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
    searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
    sidebar: "oklch(0.928886 0.031178 322.592)",
    sidebarForeground: "oklch(0.396296 0.025134 285.196)",
    sidebarMutedForeground: "oklch(0.494754 0.190937 354.544)",
    sidebarControlSurface: "oklch(0.978851 0.001321 106.424)",
    sidebarRowHover: "oklch(0.978851 0.001321 106.424)",
    sidebarRowActive: "oklch(0.978851 0.001321 106.424)",
    sidebarRowSelected: "oklch(0.978851 0.001321 106.424)",
    sidebarBorder: "oklch(0.938313 0.002552 48.717)",
    terminalBackground: "oklch(0.982446 0.010114 325.653)",
    terminalForeground: "oklch(0.325698 0.116116 325.037)",
    terminalCursor: "oklch(0.591646 0.217985 0.584)",
    terminalSelection: "oklch(0.869588 0.06751 334.899)",
    terminalScrollbar: "oklch(0.851713 0.055822 336.6)",
    terminalScrollbarHover: "oklch(0.802407 0.090963 345.892)",
  },
  variants: {
    dark: {
      canvas: "oklch(0.22813 0.020366 307.469)",
      chrome: "oklch(0.22813 0.020366 307.469)",
      toolbar: "oklch(0.22813 0.020366 307.469)",
      toolbarForeground: "oklch(0.980735 0.004092 301.426)",
      toolbarBorder: "oklch(0.266943 0.015262 302.425)",
      toolbarControl: "oklch(0.313674 0.030572 310.061)",
      toolbarControlForeground: "oklch(0.848252 0.038248 307.961)",
      toolbarControlHover: "oklch(0.364912 0.050794 308.491)",
      surface: "oklch(0.267101 0.02016 311.799)",
      surfaceRaised: "oklch(0.279864 0.021572 309.532)",
      surfaceOverlay: "oklch(0.154761 0.01316 338.901)",
      text: "oklch(0.980735 0.004092 301.426)",
      textMuted: "oklch(0.880303 0.03077 342.696)",
      border: "oklch(0.266943 0.015262 302.425)",
      input: "oklch(0.266817 0.02897 344.461)",
      focus: "oklch(0.591646 0.217985 0.584)",
      accent: "oklch(0.460685 0.185347 4.099)",
      accentForeground: "oklch(0.901233 0.057189 343.694)",
      secondary: "oklch(0.313674 0.030572 310.061)",
      secondaryForeground: "oklch(0.848252 0.038248 307.961)",
      muted: "oklch(0.360924 0.021469 316.83)",
      mutedForeground: "oklch(0.880303 0.03077 342.696)",
      placeholder: "oklch(0.657087 0.028226 307.985)",
      secondaryLabel: "oklch(0.880303 0.03077 342.696)",
      iconMuted: "oklch(0.848252 0.038248 307.961)",
      error: "oklch(0.458704 0.169677 3.815)",
      errorForeground: "oklch(0.901233 0.057189 343.694)",
      errorSurface: "oklch(0.259022 0.04799 340.062)",
      warning: "oklch(0.76859 0.164659 70.08)",
      warningForeground: "oklch(0.836861 0.164422 84.429)",
      warningSurface: "oklch(0.321706 0.036256 60.806)",
      update: "oklch(0.460685 0.185347 4.099)",
      updateForeground: "oklch(0.901233 0.057189 343.694)",
      updateSurface: "oklch(0.256077 0.063004 342.914)",
      accentSurface: "oklch(0.364912 0.050794 308.491)",
      accentSurfaceForeground: "oklch(0.964695 0.009139 341.803)",
      messageSurface: "oklch(0.273791 0.025541 309.079)",
      messageForeground: "oklch(0.949872 0.021269 306.838)",
      messageAction: "oklch(0.460685 0.185347 4.099)",
      messageActionForeground: "oklch(0.901233 0.057189 343.694)",
      messageActionHover: "oklch(0.458754 0.184639 3.857)",
      codeBackground: "oklch(0.22813 0.020366 307.469)",
      codeForeground: "oklch(0.848703 0.064239 306.645)",
      searchMatchBackground: "oklch(0.55 0.1 85)",
      searchMatchForeground: "oklch(0.970151 0 0)",
      searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
      searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
      sidebar: "oklch(0.185778 0.019368 322.159)",
      sidebarForeground: "oklch(0.967434 0.001326 286.375)",
      sidebarMutedForeground: "oklch(0.880303 0.03077 342.696)",
      sidebarControlSurface: "oklch(0.23366 0.026081 338.196)",
      sidebarRowHover: "oklch(0.23366 0.026081 338.196)",
      sidebarRowActive: "oklch(0.23366 0.026081 338.196)",
      sidebarRowSelected: "oklch(0.23366 0.026081 338.196)",
      sidebarBorder: "oklch(0.269132 0.030766 351.067)",
      terminalBackground: "oklch(0.22813 0.020366 307.469)",
      terminalForeground: "oklch(0.980735 0.004092 301.426)",
      terminalCursor: "oklch(0.591646 0.217985 0.584)",
      terminalSelection: "oklch(0.313674 0.030572 310.061)",
      terminalScrollbar: "oklch(0.266817 0.02897 344.461)",
      terminalScrollbarHover: "oklch(0.360924 0.021469 316.83)",
    },
  },
  sidebarArtwork: true,
};

export const GROVE_THEME: ThemeDefinition = {
  id: "grove",
  label: "Grove",
  appearance: "light",
  colors: {
    canvas: "oklch(0.972369 0.005497 157.15)",
    chrome: "oklch(0.972369 0.005497 157.15)",
    toolbar: "oklch(0.972369 0.005497 157.15)",
    toolbarForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarBorder: "oklch(0.909438 0.021521 164.612)",
    toolbarControl: "oklch(0.936464 0.014601 163.554)",
    toolbarControlForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarControlHover: "oklch(0.909438 0.021521 164.612)",
    surface: "oklch(0.972369 0.005497 157.15)",
    surfaceRaised: "oklch(0.949276 0.004496 159.002)",
    surfaceOverlay: "oklch(0.932695 0.003778 160.944)",
    text: "oklch(0.222003 0.03479 328.979)",
    textMuted: "oklch(0.540472 0.014944 326.176)",
    border: "oklch(0.864831 0.01312 167.255)",
    input: "oklch(0.829746 0.016084 168.234)",
    focus: "oklch(0.523295 0.112292 158.089)",
    accent: "oklch(0.523295 0.112292 158.089)",
    accentForeground: "oklch(0.990339 0.008411 325.64)",
    secondary: "oklch(0.936464 0.014601 163.554)",
    secondaryForeground: "oklch(0.222003 0.03479 328.979)",
    muted: "oklch(0.945455 0.012308 162.879)",
    mutedForeground: "oklch(0.527266 0.012309 320.683)",
    placeholder: "oklch(0.529681 0.01551 326.299)",
    secondaryLabel: "oklch(0.540472 0.014944 326.176)",
    iconMuted: "oklch(0.540472 0.014944 326.176)",
    error: "oklch(0.637823 0.237287 25.436)",
    errorForeground: "oklch(0.509494 0.208583 28.513)",
    errorSurface: "oklch(0.936968 0.014243 26.295)",
    warning: "oklch(0.772406 0.172798 65.367)",
    warningForeground: "oklch(0.545036 0.155019 45.359)",
    warningSurface: "oklch(0.953175 0.02009 93.379)",
    update: "oklch(0.523295 0.112292 158.089)",
    updateForeground: "oklch(0.388012 0.080082 158.768)",
    updateSurface: "oklch(0.900411 0.02384 164.795)",
    accentSurface: "oklch(0.909438 0.021521 164.612)",
    accentSurfaceForeground: "oklch(0.222003 0.03479 328.979)",
    messageSurface: "oklch(0.891377 0.026164 164.929)",
    messageForeground: "oklch(0.222003 0.03479 328.979)",
    messageAction: "oklch(0.535028 0.106403 77.549)",
    messageActionForeground: "oklch(0.990339 0.008411 325.64)",
    messageActionHover: "oklch(0.488753 0.096536 77.829)",
    codeBackground: "oklch(0.955888 0.004783 158.391)",
    codeForeground: "oklch(0.222003 0.03479 328.979)",
    searchMatchBackground: "oklch(0.915 0.11 85)",
    searchMatchForeground: "oklch(0.216164 0.028283 77.423)",
    searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
    searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
    sidebar: "oklch(0.936464 0.014601 163.554)",
    sidebarForeground: "oklch(0.222003 0.03479 328.979)",
    sidebarMutedForeground: "oklch(0.515606 0.011938 318.897)",
    sidebarControlSurface: "oklch(0.88585 0.011734 166.331)",
    sidebarRowHover: "oklch(0.886676 0.027374 164.983)",
    sidebarRowActive: "oklch(0.85335 0.03597 165.158)",
    sidebarRowSelected: "oklch(0.836654 0.040284 165.149)",
    sidebarBorder: "oklch(0.860274 0.010287 168.339)",
    terminalBackground: "oklch(0.972369 0.005497 157.15)",
    terminalForeground: "oklch(0.222003 0.03479 328.979)",
    terminalCursor: "oklch(0.523295 0.112292 158.089)",
    terminalSelection: "oklch(0.891377 0.026164 164.929)",
    terminalScrollbar: "oklch(0.824752 0.001392 294.641)",
    terminalScrollbarHover: "oklch(0.755495 0.004415 318.776)",
  },
  variants: {
    dark: {
      canvas: "oklch(0.260865 0.02152 162.75)",
      chrome: "oklch(0.260865 0.02152 162.75)",
      toolbar: "oklch(0.260865 0.02152 162.75)",
      toolbarForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarBorder: "oklch(0.464636 0.066083 158.72)",
      toolbarControl: "oklch(0.380487 0.048313 159.608)",
      toolbarControlForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarControlHover: "oklch(0.437021 0.060312 158.962)",
      surface: "oklch(0.260865 0.02152 162.75)",
      surfaceRaised: "oklch(0.363192 0.016572 165.32)",
      surfaceOverlay: "oklch(0.411828 0.014378 166.627)",
      text: "oklch(0.990339 0.008411 325.64)",
      textMuted: "oklch(0.666747 0.004239 187.292)",
      border: "oklch(0.457475 0.044046 160.971)",
      input: "oklch(0.519849 0.049896 160.863)",
      focus: "oklch(0.796228 0.133058 157.319)",
      accent: "oklch(0.796228 0.133058 157.319)",
      accentForeground: "oklch(0.222003 0.03479 328.979)",
      secondary: "oklch(0.380487 0.048313 159.608)",
      secondaryForeground: "oklch(0.990339 0.008411 325.64)",
      muted: "oklch(0.339728 0.039456 160.274)",
      mutedForeground: "oklch(0.715427 0.010896 171.428)",
      placeholder: "oklch(0.739243 0.002222 223.225)",
      secondaryLabel: "oklch(0.666747 0.004239 187.292)",
      iconMuted: "oklch(0.666747 0.004239 187.292)",
      error: "oklch(0.655108 0.221148 23.473)",
      errorForeground: "oklch(0.704237 0.187511 22.228)",
      errorSurface: "oklch(0.312773 0.02923 32.121)",
      warning: "oklch(0.772406 0.172798 65.367)",
      warningForeground: "oklch(0.829017 0.171221 81.038)",
      warningSurface: "oklch(0.345524 0.046882 99.736)",
      update: "oklch(0.796228 0.133058 157.319)",
      updateForeground: "oklch(0.86276 0.089288 159.704)",
      updateSurface: "oklch(0.448116 0.062637 158.86)",
      accentSurface: "oklch(0.437021 0.060312 158.962)",
      accentSurfaceForeground: "oklch(0.990339 0.008411 325.64)",
      messageSurface: "oklch(0.470111 0.067221 158.676)",
      messageForeground: "oklch(0.990339 0.008411 325.64)",
      messageAction: "oklch(0.791603 0.129713 83.299)",
      messageActionForeground: "oklch(0.222003 0.03479 328.979)",
      messageActionHover: "oklch(0.815227 0.117902 84.21)",
      codeBackground: "oklch(0.312979 0.018942 164.082)",
      codeForeground: "oklch(0.990339 0.008411 325.64)",
      searchMatchBackground: "oklch(0.55 0.1 85)",
      searchMatchForeground: "oklch(0.970151 0 0)",
      searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
      searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
      sidebar: "oklch(0.309925 0.032827 160.944)",
      sidebarForeground: "oklch(0.990339 0.008411 325.64)",
      sidebarMutedForeground: "oklch(0.711387 0.007643 175.89)",
      sidebarControlSurface: "oklch(0.432727 0.024549 163.654)",
      sidebarRowHover: "oklch(0.374959 0.047124 159.686)",
      sidebarRowActive: "oklch(0.41688 0.056069 159.165)",
      sidebarRowSelected: "oklch(0.437466 0.060406 158.958)",
      sidebarBorder: "oklch(0.569253 0.015933 167.062)",
      terminalBackground: "oklch(0.260865 0.02152 162.75)",
      terminalForeground: "oklch(0.990339 0.008411 325.64)",
      terminalCursor: "oklch(0.796228 0.133058 157.319)",
      terminalSelection: "oklch(0.464636 0.066083 158.72)",
      terminalScrollbar: "oklch(0.594692 0.006862 176.022)",
      terminalScrollbarHover: "oklch(0.687968 0.00354 193.55)",
    },
  },
  sidebarArtwork: true,
};

export const OCEAN_THEME: ThemeDefinition = {
  id: "ocean",
  label: "Ocean",
  appearance: "light",
  colors: {
    canvas: "oklch(0.974199 0.002856 241.597)",
    chrome: "oklch(0.974199 0.002856 241.597)",
    toolbar: "oklch(0.974199 0.002856 241.597)",
    toolbarForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarBorder: "oklch(0.91295 0.018827 241.836)",
    toolbarControl: "oklch(0.939254 0.01193 241.729)",
    toolbarControlForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarControlHover: "oklch(0.91295 0.018827 241.836)",
    surface: "oklch(0.974199 0.002856 241.597)",
    surfaceRaised: "oklch(0.951058 0.002962 258.339)",
    surfaceOverlay: "oklch(0.934442 0.003181 269.1)",
    text: "oklch(0.222003 0.03479 328.979)",
    textMuted: "oklch(0.541555 0.017468 323.531)",
    border: "oklch(0.867646 0.013482 252.362)",
    input: "oklch(0.832939 0.017389 252.598)",
    focus: "oklch(0.536684 0.120219 247.01)",
    accent: "oklch(0.536684 0.120219 247.01)",
    accentForeground: "oklch(0.990339 0.008411 325.64)",
    secondary: "oklch(0.939254 0.01193 241.729)",
    secondaryForeground: "oklch(0.222003 0.03479 328.979)",
    muted: "oklch(0.948004 0.009649 241.695)",
    mutedForeground: "oklch(0.528741 0.01828 313.823)",
    placeholder: "oklch(0.530733 0.01795 323.79)",
    secondaryLabel: "oklch(0.541555 0.017468 323.531)",
    iconMuted: "oklch(0.541555 0.017468 323.531)",
    error: "oklch(0.637823 0.237287 25.436)",
    errorForeground: "oklch(0.509494 0.208583 28.513)",
    errorSurface: "oklch(0.938747 0.016377 7.186)",
    warning: "oklch(0.772406 0.172798 65.367)",
    warningForeground: "oklch(0.546927 0.155556 45.359)",
    warningSurface: "oklch(0.954846 0.016009 81.731)",
    update: "oklch(0.536684 0.120219 247.01)",
    updateForeground: "oklch(0.397497 0.084999 246.523)",
    updateSurface: "oklch(0.904165 0.021144 241.874)",
    accentSurface: "oklch(0.91295 0.018827 241.836)",
    accentSurfaceForeground: "oklch(0.222003 0.03479 328.979)",
    messageSurface: "oklch(0.895373 0.023469 241.913)",
    messageForeground: "oklch(0.222003 0.03479 328.979)",
    messageAction: "oklch(0.493961 0.08175 201.584)",
    messageActionForeground: "oklch(0.990339 0.008411 325.64)",
    messageActionHover: "oklch(0.45151 0.074407 201.516)",
    codeBackground: "oklch(0.957684 0.002906 253.68)",
    codeForeground: "oklch(0.222003 0.03479 328.979)",
    searchMatchBackground: "oklch(0.915 0.11 85)",
    searchMatchForeground: "oklch(0.216164 0.028283 77.423)",
    searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
    searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
    sidebar: "oklch(0.939254 0.01193 241.729)",
    sidebarForeground: "oklch(0.222003 0.03479 328.979)",
    sidebarMutedForeground: "oklch(0.517366 0.018944 311.433)",
    sidebarControlSurface: "oklch(0.888479 0.011475 251.638)",
    sidebarRowHover: "oklch(0.890798 0.024681 241.933)",
    sidebarRowActive: "oklch(0.858363 0.033325 242.089)",
    sidebarRowSelected: "oklch(0.842113 0.037689 242.174)",
    sidebarBorder: "oklch(0.862823 0.011384 256.926)",
    terminalBackground: "oklch(0.974199 0.002856 241.597)",
    terminalForeground: "oklch(0.222003 0.03479 328.979)",
    terminalCursor: "oklch(0.536684 0.120219 247.01)",
    terminalSelection: "oklch(0.895373 0.023469 241.913)",
    terminalScrollbar: "oklch(0.826271 0.006191 305.456)",
    terminalScrollbarHover: "oklch(0.756866 0.008685 313.721)",
  },
  variants: {
    dark: {
      canvas: "oklch(0.242641 0.024125 250.573)",
      chrome: "oklch(0.242641 0.024125 250.573)",
      toolbar: "oklch(0.242641 0.024125 250.573)",
      toolbarForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarBorder: "oklch(0.439946 0.0561 243.479)",
      toolbarControl: "oklch(0.358725 0.043145 244.911)",
      toolbarControlForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarControlHover: "oklch(0.413315 0.051874 243.855)",
      surface: "oklch(0.242641 0.024125 250.573)",
      surfaceRaised: "oklch(0.348439 0.019942 253.696)",
      surfaceOverlay: "oklch(0.398517 0.018232 255.72)",
      text: "oklch(0.990339 0.008411 325.64)",
      textMuted: "oklch(0.652227 0.01149 273.31)",
      border: "oklch(0.438653 0.039496 245.44)",
      input: "oklch(0.500905 0.043574 244.781)",
      focus: "oklch(0.758933 0.105833 241.548)",
      accent: "oklch(0.758933 0.105833 241.548)",
      accentForeground: "oklch(0.222003 0.03479 328.979)",
      secondary: "oklch(0.358725 0.043145 244.911)",
      secondaryForeground: "oklch(0.990339 0.008411 325.64)",
      muted: "oklch(0.319287 0.036766 246.065)",
      mutedForeground: "oklch(0.691936 0.016294 261.588)",
      placeholder: "oklch(0.721641 0.010192 281.271)",
      secondaryLabel: "oklch(0.652227 0.01149 273.31)",
      iconMuted: "oklch(0.652227 0.01149 273.31)",
      error: "oklch(0.655108 0.221148 23.473)",
      errorForeground: "oklch(0.702184 0.189226 22.228)",
      errorSurface: "oklch(0.298933 0.036443 350.094)",
      warning: "oklch(0.772406 0.172798 65.367)",
      warningForeground: "oklch(0.829017 0.171221 81.038)",
      warningSurface: "oklch(0.329449 0.028712 84.495)",
      update: "oklch(0.758933 0.105833 241.548)",
      updateForeground: "oklch(0.840844 0.069217 240.151)",
      updateSurface: "oklch(0.424017 0.053575 243.695)",
      accentSurface: "oklch(0.413315 0.051874 243.855)",
      accentSurfaceForeground: "oklch(0.990339 0.008411 325.64)",
      messageSurface: "oklch(0.445224 0.056936 243.413)",
      messageForeground: "oklch(0.990339 0.008411 325.64)",
      messageAction: "oklch(0.793363 0.105022 199.893)",
      messageActionForeground: "oklch(0.222003 0.03479 328.979)",
      messageActionHover: "oklch(0.815308 0.096174 199.862)",
      codeBackground: "oklch(0.29661 0.021883 251.968)",
      codeForeground: "oklch(0.990339 0.008411 325.64)",
      searchMatchBackground: "oklch(0.55 0.1 85)",
      searchMatchForeground: "oklch(0.970151 0 0)",
      searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
      searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
      sidebar: "oklch(0.290387 0.032043 247.274)",
      sidebarForeground: "oklch(0.990339 0.008411 325.64)",
      sidebarMutedForeground: "oklch(0.69099 0.01395 266.424)",
      sidebarControlSurface: "oklch(0.417822 0.02535 250.162)",
      sidebarRowHover: "oklch(0.353381 0.042285 245.043)",
      sidebarRowActive: "oklch(0.393878 0.048778 244.179)",
      sidebarRowSelected: "oklch(0.413744 0.051943 243.848)",
      sidebarBorder: "oklch(0.55859 0.019001 256.223)",
      terminalBackground: "oklch(0.242641 0.024125 250.573)",
      terminalForeground: "oklch(0.990339 0.008411 325.64)",
      terminalCursor: "oklch(0.758933 0.105833 241.548)",
      terminalSelection: "oklch(0.439946 0.0561 243.479)",
      terminalScrollbar: "oklch(0.58613 0.012959 267.22)",
      terminalScrollbarHover: "oklch(0.681569 0.010909 276.465)",
    },
  },
  sidebarArtwork: true,
};

export const EMBER_THEME: ThemeDefinition = {
  id: "ember",
  label: "Ember",
  appearance: "light",
  colors: {
    canvas: "oklch(0.976527 0.002685 60.725)",
    chrome: "oklch(0.976527 0.002685 60.725)",
    toolbar: "oklch(0.976527 0.002685 60.725)",
    toolbarForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarBorder: "oklch(0.916502 0.01832 49.597)",
    toolbarControl: "oklch(0.942267 0.01151 50.785)",
    toolbarControlForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarControlHover: "oklch(0.916502 0.01832 49.597)",
    surface: "oklch(0.976527 0.002685 60.725)",
    surfaceRaised: "oklch(0.953321 0.002701 42.266)",
    surfaceOverlay: "oklch(0.936659 0.002879 29.96)",
    text: "oklch(0.222003 0.03479 328.979)",
    textMuted: "oklch(0.543023 0.017316 331.964)",
    border: "oklch(0.870631 0.013204 39.431)",
    input: "oklch(0.836213 0.017153 38.661)",
    focus: "oklch(0.552831 0.129438 44.656)",
    accent: "oklch(0.552831 0.129438 44.656)",
    accentForeground: "oklch(0.990339 0.008411 325.64)",
    secondary: "oklch(0.942267 0.01151 50.785)",
    secondaryForeground: "oklch(0.222003 0.03479 328.979)",
    muted: "oklch(0.950842 0.009273 51.528)",
    mutedForeground: "oklch(0.530413 0.018453 341.181)",
    placeholder: "oklch(0.532339 0.017796 331.748)",
    secondaryLabel: "oklch(0.543023 0.017316 331.964)",
    iconMuted: "oklch(0.543023 0.017316 331.964)",
    error: "oklch(0.637823 0.237287 25.436)",
    errorForeground: "oklch(0.509494 0.208583 28.513)",
    errorSurface: "oklch(0.941094 0.019938 19.375)",
    warning: "oklch(0.772406 0.172798 65.367)",
    warningForeground: "oklch(0.549154 0.156188 45.359)",
    warningSurface: "oklch(0.957148 0.020843 76.702)",
    update: "oklch(0.552831 0.129438 44.656)",
    updateForeground: "oklch(0.408647 0.091207 45.037)",
    updateSurface: "oklch(0.907902 0.020621 49.36)",
    accentSurface: "oklch(0.916502 0.01832 49.597)",
    accentSurfaceForeground: "oklch(0.222003 0.03479 328.979)",
    messageSurface: "oklch(0.899296 0.022939 49.163)",
    messageForeground: "oklch(0.222003 0.03479 328.979)",
    messageAction: "oklch(0.516323 0.161628 24.82)",
    messageActionForeground: "oklch(0.990339 0.008411 325.64)",
    messageActionHover: "oklch(0.471223 0.145843 24.688)",
    codeBackground: "oklch(0.959965 0.002668 47.512)",
    codeForeground: "oklch(0.222003 0.03479 328.979)",
    searchMatchBackground: "oklch(0.915 0.11 85)",
    searchMatchForeground: "oklch(0.216164 0.028283 77.423)",
    searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
    searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
    sidebar: "oklch(0.942267 0.01151 50.785)",
    sidebarForeground: "oklch(0.222003 0.03479 328.979)",
    sidebarMutedForeground: "oklch(0.519146 0.019214 343.427)",
    sidebarControlSurface: "oklch(0.891332 0.011179 40.596)",
    sidebarRowHover: "oklch(0.894819 0.024151 49.073)",
    sidebarRowActive: "oklch(0.863104 0.032855 48.586)",
    sidebarRowSelected: "oklch(0.84723 0.037292 48.403)",
    sidebarBorder: "oklch(0.865593 0.011154 35.246)",
    terminalBackground: "oklch(0.976527 0.002685 60.725)",
    terminalForeground: "oklch(0.222003 0.03479 328.979)",
    terminalCursor: "oklch(0.552831 0.129438 44.656)",
    terminalSelection: "oklch(0.899296 0.022939 49.163)",
    terminalScrollbar: "oklch(0.828185 0.005884 349.533)",
    terminalScrollbarHover: "oklch(0.758584 0.008423 341.16)",
  },
  variants: {
    dark: {
      canvas: "oklch(0.245899 0.019144 42.044)",
      chrome: "oklch(0.245899 0.019144 42.044)",
      toolbar: "oklch(0.245899 0.019144 42.044)",
      toolbarForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarBorder: "oklch(0.442681 0.0608 50.795)",
      toolbarControl: "oklch(0.361499 0.044052 49.515)",
      toolbarControlForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarControlHover: "oklch(0.416048 0.055354 50.484)",
      surface: "oklch(0.245899 0.019144 42.044)",
      surfaceRaised: "oklch(0.351262 0.01565 37.592)",
      surfaceOverlay: "oklch(0.401111 0.014308 34.896)",
      text: "oklch(0.990339 0.008411 325.64)",
      textMuted: "oklch(0.654017 0.009505 13.287)",
      border: "oklch(0.44099 0.040202 48.807)",
      input: "oklch(0.503003 0.045721 49.44)",
      focus: "oklch(0.762174 0.124117 52.082)",
      accent: "oklch(0.762174 0.124117 52.082)",
      accentForeground: "oklch(0.222003 0.03479 328.979)",
      secondary: "oklch(0.361499 0.044052 49.515)",
      secondaryForeground: "oklch(0.990339 0.008411 325.64)",
      muted: "oklch(0.322144 0.03574 48.309)",
      mutedForeground: "oklch(0.692479 0.015227 30.963)",
      placeholder: "oklch(0.723533 0.008741 4.515)",
      secondaryLabel: "oklch(0.654017 0.009505 13.287)",
      iconMuted: "oklch(0.654017 0.009505 13.287)",
      error: "oklch(0.655108 0.221148 23.473)",
      errorForeground: "oklch(0.702184 0.189226 22.228)",
      errorSurface: "oklch(0.310955 0.059624 24.334)",
      warning: "oklch(0.772406 0.172798 65.367)",
      warningForeground: "oklch(0.829017 0.171221 81.038)",
      warningSurface: "oklch(0.339137 0.055638 66.911)",
      update: "oklch(0.762174 0.124117 52.082)",
      updateForeground: "oklch(0.841456 0.079585 53.521)",
      updateSurface: "oklch(0.426749 0.057547 50.618)",
      accentSurface: "oklch(0.416048 0.055354 50.484)",
      accentSurfaceForeground: "oklch(0.990339 0.008411 325.64)",
      messageSurface: "oklch(0.447961 0.061874 50.849)",
      messageForeground: "oklch(0.990339 0.008411 325.64)",
      messageAction: "oklch(0.747955 0.135578 29.432)",
      messageActionForeground: "oklch(0.222003 0.03479 328.979)",
      messageActionHover: "oklch(0.775116 0.117953 29.014)",
      codeBackground: "oklch(0.299662 0.017229 39.973)",
      codeForeground: "oklch(0.990339 0.008411 325.64)",
      searchMatchBackground: "oklch(0.55 0.1 85)",
      searchMatchForeground: "oklch(0.970151 0 0)",
      searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
      searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
      sidebar: "oklch(0.293349 0.029554 46.882)",
      sidebarForeground: "oklch(0.990339 0.008411 325.64)",
      sidebarMutedForeground: "oklch(0.691874 0.012538 24.638)",
      sidebarControlSurface: "oklch(0.420227 0.022893 43.226)",
      sidebarRowHover: "oklch(0.356163 0.042933 49.385)",
      sidebarRowActive: "oklch(0.396617 0.051353 50.201)",
      sidebarRowSelected: "oklch(0.416477 0.055442 50.489)",
      sidebarBorder: "oklch(0.560372 0.016998 36.179)",
      terminalBackground: "oklch(0.245899 0.019144 42.044)",
      terminalForeground: "oklch(0.990339 0.008411 325.64)",
      terminalCursor: "oklch(0.762174 0.124117 52.082)",
      terminalSelection: "oklch(0.442681 0.0608 50.795)",
      terminalScrollbar: "oklch(0.587861 0.010463 20.444)",
      terminalScrollbarHover: "oklch(0.682876 0.009156 9.796)",
    },
  },
  sidebarArtwork: true,
};

export const IRIS_THEME: ThemeDefinition = {
  id: "iris",
  label: "Iris",
  appearance: "light",
  colors: {
    canvas: "oklch(0.976531 0.003855 303.226)",
    chrome: "oklch(0.976531 0.003855 303.226)",
    toolbar: "oklch(0.976531 0.003855 303.226)",
    toolbarForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarBorder: "oklch(0.914882 0.022965 299.986)",
    toolbarControl: "oklch(0.941387 0.014687 300.474)",
    toolbarControlForeground: "oklch(0.222003 0.03479 328.979)",
    toolbarControlHover: "oklch(0.914882 0.022965 299.986)",
    surface: "oklch(0.976531 0.003855 303.226)",
    surfaceRaised: "oklch(0.953326 0.004536 307.676)",
    surfaceOverlay: "oklch(0.936665 0.005041 310.132)",
    text: "oklch(0.222003 0.03479 328.979)",
    textMuted: "oklch(0.543042 0.018894 325.652)",
    border: "oklch(0.869608 0.018226 303.859)",
    input: "oklch(0.834773 0.023405 303.676)",
    focus: "oklch(0.525348 0.15373 294.176)",
    accent: "oklch(0.525348 0.15373 294.176)",
    accentForeground: "oklch(0.990339 0.008411 325.64)",
    secondary: "oklch(0.941387 0.014687 300.474)",
    secondaryForeground: "oklch(0.222003 0.03479 328.979)",
    muted: "oklch(0.950194 0.011956 300.733)",
    mutedForeground: "oklch(0.529955 0.022319 321.556)",
    placeholder: "oklch(0.532177 0.019333 325.784)",
    secondaryLabel: "oklch(0.543042 0.018894 325.652)",
    iconMuted: "oklch(0.543042 0.018894 325.652)",
    error: "oklch(0.637823 0.237287 25.436)",
    errorForeground: "oklch(0.509494 0.208583 28.513)",
    errorSurface: "oklch(0.941043 0.019582 4.235)",
    warning: "oklch(0.772406 0.172798 65.367)",
    warningForeground: "oklch(0.549154 0.156188 45.359)",
    warningSurface: "oklch(0.957054 0.016197 69.932)",
    update: "oklch(0.525348 0.15373 294.176)",
    updateForeground: "oklch(0.389926 0.10825 294.547)",
    updateSurface: "oklch(0.90602 0.025754 299.867)",
    accentSurface: "oklch(0.914882 0.022965 299.986)",
    accentSurfaceForeground: "oklch(0.222003 0.03479 328.979)",
    messageSurface: "oklch(0.897143 0.028558 299.758)",
    messageForeground: "oklch(0.222003 0.03479 328.979)",
    messageAction: "oklch(0.516084 0.185229 340.776)",
    messageActionForeground: "oklch(0.990339 0.008411 325.64)",
    messageActionHover: "oklch(0.471003 0.16748 340.687)",
    codeBackground: "oklch(0.95997 0.004338 306.542)",
    codeForeground: "oklch(0.222003 0.03479 328.979)",
    searchMatchBackground: "oklch(0.915 0.11 85)",
    searchMatchForeground: "oklch(0.216164 0.028283 77.423)",
    searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
    searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
    sidebar: "oklch(0.941387 0.014687 300.474)",
    sidebarForeground: "oklch(0.222003 0.03479 328.979)",
    sidebarMutedForeground: "oklch(0.518417 0.023683 320.681)",
    sidebarControlSurface: "oklch(0.890512 0.0155 303.803)",
    sidebarRowHover: "oklch(0.892522 0.030022 299.704)",
    sidebarRowActive: "oklch(0.85971 0.040501 299.36)",
    sidebarRowSelected: "oklch(0.843236 0.045818 299.198)",
    sidebarBorder: "oklch(0.864805 0.015938 305.371)",
    terminalBackground: "oklch(0.976531 0.003855 303.226)",
    terminalForeground: "oklch(0.222003 0.03479 328.979)",
    terminalCursor: "oklch(0.525348 0.15373 294.176)",
    terminalSelection: "oklch(0.897143 0.028558 299.758)",
    terminalScrollbar: "oklch(0.828195 0.008526 318.858)",
    terminalScrollbarHover: "oklch(0.758596 0.010892 321.538)",
  },
  variants: {
    dark: {
      canvas: "oklch(0.225975 0.031062 293.741)",
      chrome: "oklch(0.225975 0.031062 293.741)",
      toolbar: "oklch(0.225975 0.031062 293.741)",
      toolbarForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarBorder: "oklch(0.395417 0.085554 294.182)",
      toolbarControl: "oklch(0.325405 0.063614 294.23)",
      toolbarControlForeground: "oklch(0.990339 0.008411 325.64)",
      toolbarControlHover: "oklch(0.372436 0.07841 294.204)",
      surface: "oklch(0.225975 0.031062 293.741)",
      surfaceRaised: "oklch(0.335291 0.026008 296.394)",
      surfaceOverlay: "oklch(0.386739 0.024023 297.509)",
      text: "oklch(0.990339 0.008411 325.64)",
      textMuted: "oklch(0.640465 0.016197 304.171)",
      border: "oklch(0.40874 0.058536 295.893)",
      input: "oklch(0.46756 0.065775 296.265)",
      focus: "oklch(0.671712 0.169136 293.929)",
      accent: "oklch(0.671712 0.169136 293.929)",
      accentForeground: "oklch(0.222003 0.03479 328.979)",
      secondary: "oklch(0.325405 0.063614 294.23)",
      secondaryForeground: "oklch(0.990339 0.008411 325.64)",
      muted: "oklch(0.291515 0.05276 294.209)",
      mutedForeground: "oklch(0.663321 0.025932 301.862)",
      placeholder: "oklch(0.706249 0.014508 306.607)",
      secondaryLabel: "oklch(0.640465 0.016197 304.171)",
      iconMuted: "oklch(0.640465 0.016197 304.171)",
      error: "oklch(0.655108 0.221148 23.473)",
      errorForeground: "oklch(0.702184 0.189226 22.228)",
      errorSurface: "oklch(0.291658 0.054707 352.238)",
      warning: "oklch(0.772406 0.172798 65.367)",
      warningForeground: "oklch(0.829017 0.171221 81.038)",
      warningSurface: "oklch(0.318952 0.033845 51.646)",
      update: "oklch(0.671712 0.169136 293.929)",
      updateForeground: "oklch(0.785032 0.108439 296.344)",
      updateSurface: "oklch(0.381668 0.081286 294.195)",
      accentSurface: "oklch(0.372436 0.07841 294.204)",
      accentSurfaceForeground: "oklch(0.990339 0.008411 325.64)",
      messageSurface: "oklch(0.399975 0.086965 294.177)",
      messageForeground: "oklch(0.990339 0.008411 325.64)",
      messageAction: "oklch(0.789904 0.130063 337.621)",
      messageActionForeground: "oklch(0.222003 0.03479 328.979)",
      messageActionHover: "oklch(0.813537 0.114101 337.23)",
      codeBackground: "oklch(0.281873 0.028308 295.193)",
      codeForeground: "oklch(0.990339 0.008411 325.64)",
      searchMatchBackground: "oklch(0.55 0.1 85)",
      searchMatchForeground: "oklch(0.970151 0 0)",
      searchMatchActiveBackground: "oklch(0.774202 0.151946 74.331)",
      searchMatchActiveForeground: "oklch(0.216164 0.028283 77.423)",
      sidebar: "oklch(0.266743 0.044689 294.138)",
      sidebarForeground: "oklch(0.990339 0.008411 325.64)",
      sidebarMutedForeground: "oklch(0.668773 0.021522 302.949)",
      sidebarControlSurface: "oklch(0.399977 0.035678 297.031)",
      sidebarRowHover: "oklch(0.320808 0.062152 294.23)",
      sidebarRowActive: "oklch(0.355677 0.073167 294.217)",
      sidebarRowSelected: "oklch(0.372806 0.078525 294.203)",
      sidebarBorder: "oklch(0.545895 0.027522 299.871)",
      terminalBackground: "oklch(0.225975 0.031062 293.741)",
      terminalForeground: "oklch(0.990339 0.008411 325.64)",
      terminalCursor: "oklch(0.671712 0.169136 293.929)",
      terminalSelection: "oklch(0.395417 0.085554 294.182)",
      terminalScrollbar: "oklch(0.578663 0.017888 302.229)",
      terminalScrollbarHover: "oklch(0.676012 0.015271 305.433)",
    },
  },
  sidebarArtwork: true,
};

// 3mber fork: Ember-Nyx, dark-only built-in. Colors derive from the dark
// token blocks of apps/web/src/index.css (see scripts/theme/build.py);
// the CSS carries the generated coal-sky artwork. Regenerate both with
// `python3 scripts/theme/build.py` and re-inline from ember-nyx.json.
export const EMBER_NYX_THEME: ThemeDefinition = {
  id: "ember-nyx",
  label: "Ember-Nyx",
  appearance: "dark",
  colors: {
    canvas: "oklch(0.152 0.013 40)",
    chrome: "oklch(0.152 0.013 40)",
    toolbar: "oklch(0.152 0.013 40)",
    toolbarForeground: "oklch(0.945 0.012 60)",
    toolbarBorder: "oklch(0.945 0.012 60 / 9%)",
    toolbarControl: "oklch(0.21 0.017 45)",
    toolbarControlForeground: "oklch(0.945 0.012 60)",
    toolbarControlHover: "oklch(0.255 0.02 46)",
    surface: "oklch(0.21 0.017 45)",
    surfaceRaised: "oklch(0.21 0.017 45)",
    surfaceOverlay: "oklch(0.21 0.017 45)",
    text: "oklch(0.945 0.012 60)",
    textMuted: "#818181",
    border: "oklch(0.945 0.012 60 / 9%)",
    input: "oklch(0.945 0.012 60 / 14%)",
    focus: "oklch(0.685 0.148 50.8)",
    accent: "#346bf1",
    accentForeground: "#ffffff",
    secondary: "oklch(0.945 0.012 60 / 4%)",
    secondaryForeground: "oklch(0.945 0.012 60)",
    muted: "oklch(0.185 0.015 44)",
    mutedForeground: "oklch(0.71 0.022 52)",
    placeholder: "oklch(0.71 0.022 52)",
    secondaryLabel: "oklch(0.66 0.02 50)",
    iconMuted: "oklch(0.71 0.022 52)",
    error: "#fb414a",
    errorForeground: "#ff6467",
    errorSurface: "#301214",
    warning: "#fe9a00",
    warningForeground: "#ffb900",
    warningSurface: "#312108",
    update: "oklch(0.685 0.148 50.8)",
    updateForeground: "oklch(0.685 0.148 50.8)",
    updateSurface: "#121b34",
    accentSurface: "oklch(0.255 0.02 46)",
    accentSurfaceForeground: "oklch(0.96 0.01 62)",
    messageSurface: "oklch(0.255 0.02 46)",
    messageForeground: "oklch(0.945 0.012 60)",
    messageAction: "oklch(0.685 0.148 50.8)",
    messageActionForeground: "#ffffff",
    messageActionHover: "#3061d9",
    codeBackground: "#111111",
    codeForeground: "oklch(0.945 0.012 60)",
    searchMatchBackground: "#8c6c1f",
    searchMatchForeground: "#f5f5f5",
    searchMatchActiveBackground: "#eea52b",
    searchMatchActiveForeground: "#21180a",
    sidebar: "oklch(0.178 0.015 43)",
    sidebarForeground: "oklch(0.945 0.012 60)",
    sidebarMutedForeground: "oklch(0.7 0.022 52)",
    sidebarControlSurface: "oklch(0.185 0.015 44)",
    sidebarRowHover: "#131313",
    sidebarRowActive: "#1a1b1b",
    sidebarRowSelected: "#111111",
    sidebarBorder: "oklch(0.945 0.012 60 / 9%)",
    terminalBackground: "oklch(0.152 0.013 40)",
    terminalForeground: "oklch(0.945 0.012 60)",
    terminalCursor: "rgb(232 184 120)",
    terminalSelection: "#343a47",
    terminalScrollbar: "#222222",
    terminalScrollbarHover: "#363636",
  },
  css: "/* 3mber Ember (dark): banked-coal sky, rising heat washes and ember glows.
   Structure mirrors the Nyx theme (Deepusleepy/t3-nyx-theme): generated art
   behind translucent panels, LED grid, sheen edges, key glows. The nebula
   material is translated to coals: charcoal-brown depths, burnt-orange and
   amber heat, sparks instead of stars. Build: python3 build.py */
.dark {
  --ember-art-width: max(1920px, 100vw, 100dvh * 16 / 9);
  --ember-dot: calc(var(--ember-art-width) / 480);
  --ember-grid: linear-gradient(90deg, #000 1px, transparent 0) 100% 100% / var(--ember-dot) var(--ember-dot), linear-gradient(0deg, #000 1px, transparent 0) 100% 100% / var(--ember-dot) var(--ember-dot);
  --ember-sheen-edge: inset 0 -14px 22px -16px #d97e338c, inset 0 1px 0 #ffffff0d;
  --ember-art: url(data:image/webp;base64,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);
  --ember-sky: var(--ember-art) 100% 100% / var(--ember-art-width) no-repeat;
  --ember-shine: radial-gradient(100% 60% at top, #ffffff1f, transparent 70%);
}

.dark,
[data-app-sidebar],
[data-workspace-area=\"settings-nav\"] {
  --sidebar-row-hover: #ffb37a14 !important;
  --sidebar-row-active: #ffb37a1f !important;
  --sidebar-row-selected: #d97e3329 !important;
}

[data-slot=\"sidebar-wrapper\"] {
  background: var(--ember-grid), var(--ember-sky) #070302;
  image-rendering: pixelated;

  & > * {
    image-rendering: auto;
  }
}

[data-chat-canvas]:has(.messages-timeline-scroll):not([data-side-chat-pane] *) {
  background: #0a0503bd;
}

[data-workspace-area=\"panel\"],
[data-workspace-area=\"pull-requests\"],
main[data-workspace-area=\"issues\"] {
  background: #0d0603d1;
  border-color: #ffffff12;
}

[data-slot=\"dialog-popup\"][data-app-modal] {
  background: linear-gradient(#0d0603d1 0 0), var(--ember-grid), var(--ember-sky) #070302;
  background-attachment: fixed;
  border-color: #ffffff12;
  image-rendering: pixelated;

  & > * {
    image-rendering: auto;
  }
}

[data-chat-canvas],
[data-slot=\"sidebar-inset\"],
[data-slot=\"sidebar-inset\"] > div,
[data-chat-canvas] :is([data-workspace-area=\"conversation\"], [data-timeline-loading], .messages-timeline-scroll, [data-chat-composer-form]),
[data-workspace-area=\"panel\"] :is([class~=\"bg-background\"], [class~=\"bg-card\"]),
[data-settings-page-scroll],
[data-workspace-area=\"pull-requests\"] header,
[data-workspace-area=\"issues\"] :is(header, [class~=\"bg-background\"]) {
  background: transparent;
}

[data-slot=\"sidebar-container\"] {
  border-right-color: #170c06 !important;
}

[data-slot=\"sidebar-inner\"] {
  background: color-mix(in srgb, #0d0603 max(22%, var(--glass-opacity) * 1.9 - 90%), transparent);
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
}

[data-thread-item] [aria-current=\"page\"] {
  background: linear-gradient(90deg, #d97e3352, #f59e4c1f 60%, transparent);
  box-shadow: var(--ember-sheen-edge);
  border-color: transparent;
  border-radius: 10px;
}

[data-chat-header] {
  background: #0d0603c7 !important;
}

[data-chat-column]:not(:has(.messages-timeline-scroll)) [data-chat-header] {
  background: transparent !important;
}

[data-chat-canvas]:not(:has(.messages-timeline-scroll)) {
  & [data-chat-composer-stack]::before {
    content: \"3mber\";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    margin-bottom: max(84px, 0.45em);
    z-index: -1;
    padding: 0 0.12em 0 0.05em;
    text-align: center;
    font: 800 clamp(92px, min(12.5vw, 21vh), 186px) / 1 var(--font-sans);
    letter-spacing: -0.02em;
    white-space: nowrap;
    color: transparent;
    background: var(--ember-grid), linear-gradient(170deg, #ffd9a8, #f59e4c);
    background-attachment: fixed, fixed, scroll;
    background-clip: text;
    opacity: 0.55;
    mix-blend-mode: plus-lighter;
    pointer-events: none;
  }

  & [data-chat-composer-stack]::after {
    content: \"\";
    position: absolute;
    left: 50%;
    top: 0;
    width: min(60vw, 760px);
    height: min(46vh, 420px);
    translate: -50% -92%;
    z-index: -2;
    background: radial-gradient(closest-side, #000000b8, #0006 55%, transparent);
    pointer-events: none;
  }

  & [data-slot=\"composer-host\"]::before {
    background-color: color-mix(in srgb, #1d0f08 max(62%, var(--glass-opacity)), #0000);
  }
}

[data-user-message-bubble] {
  background: linear-gradient(90deg, #d97e333d, #f59e4c1a 60%, #f59e4c0a), #170b06cc;
  box-shadow: var(--ember-sheen-edge);
  border-radius: 14px;
}

[data-slot=\"composer-shell\"]::before {
  background-image: linear-gradient(100deg, #d97e331a, #f59e4c08 55%, transparent 80%);
}

[data-chat-canvas]:has(.messages-timeline-scroll) [data-slot=\"composer-shell\"]::before,
[data-chat-canvas] [data-slot=\"composer-host\"]::before {
  background-image: linear-gradient(90deg, #d97e3330, #f59e4c12 60%, #f59e4c05);
  box-shadow: inset 0 -18px 28px -20px #d97e3366, inset 0 1px 0 #ffffff0d;
}

[data-slot=\"composer-context-strip\"] {
  background: transparent;
  backdrop-filter: none;
  box-shadow: none;
  border: 0;
}

[data-chat-canvas]:has([data-slot=\"composer-context-strip\"]) [data-assistant-citation-viewport] {
  mask-image: linear-gradient(#000 calc(100% - 5rem), #0000 calc(100% - 3.5rem));
}

:is([class~=\"bg-warning-surface\"], [class~=\"bg-error-surface\"]) {
  border-color: #ffb37a17;
}

[data-thread-details-card] {
  background-image: linear-gradient(135deg, #d97e3324, #f59e4c0a 55%, transparent 85%);
  border-color: #ffb37a17;
  box-shadow: 0 18px 40px -26px #d97e3373;
}

[data-workspace-area=\"settings-nav\"] {
  background: #00000047;
  border-color: #ffffff0f;

  & [data-slot=\"sidebar-menu-button\"][data-active=\"true\"] {
    background: linear-gradient(90deg, #d97e3347, #f59e4c1a 60%, #f59e4c08);
    box-shadow: var(--ember-sheen-edge);
  }
}

[data-slot=\"switch\"][data-checked] {
  background: linear-gradient(90deg, #d97e338c, #f59e4c33), #170b06;
  box-shadow: inset 0 -8px 14px -10px #ffb37acc, inset 0 1px 0 #ffffff14;
  border-color: transparent;
}

[data-slot=\"toggle\"][aria-pressed=\"true\"] {
  background: linear-gradient(90deg, #d97e334c, #f59e4c1a), #170b06;
  color: #ffe9d2;
  box-shadow: inset 0 -8px 14px -10px #d97e3399, inset 0 1px 0 #ffffff14;
}

[data-chat-composer-form] button[class~=\"bg-message-action\"]:not(:disabled),
[data-chat-composer-form] button[class~=\"bg-destructive/90\"] {
  background: var(--ember-shine), linear-gradient(150deg, var(--ember-key)), #170b06;
  box-shadow: inset 0 1px 0 #ffffff26, inset 0 -8px 14px -10px var(--ember-key-glow), 0 0 0 1px var(--ember-key-rim), 0 4px 14px -6px var(--ember-key-glow);
  color: #fff3e2;
  --ember-key: #d97e3380, #f59e4c26 60%, #8a471826;
  --ember-key-glow: #ffb37acc;
  --ember-key-rim: #ffb37a33;
}

[data-chat-composer-form] button[class~=\"bg-destructive/90\"] {
  --ember-key: #e0564b80, #e0564b26 60%, #a8322626;
  --ember-key-glow: #ff7a6bcc;
  --ember-key-rim: #ff9e9233;
}

[data-slot=\"switch-thumb\"] {
  background: #ffe9d2;
}

[data-slot=\"popover-popup\"]:not(:has([data-thread-details-card])),
[data-slot=\"menu-popup\"] {
  background: linear-gradient(160deg, #d97e331f, #0000 45%), color-mix(in srgb, #170b06 var(--glass-opacity), #0000);
  border-color: #ffb37a1f;
  box-shadow: inset 0 1px 0 #ffffff0f, 0 24px 60px -20px #000000e6;
}

[data-app-modal] {
  & [style*=\"d) 30%\"] {
    background: #5a2c10 !important;
  }

  & [style*=\"d) 60%\"] {
    background: #b25f22 !important;
  }

  & [style*=\"d) 72%\"] {
    background: #ffc46b !important;
  }
}
",
};

export const BUILT_IN_THEMES: ReadonlyArray<ThemeDefinition> = [
  T3_CHAT_THEME,
  GROVE_THEME,
  OCEAN_THEME,
  EMBER_THEME,
  IRIS_THEME,
  EMBER_NYX_THEME,
];

export function getThemeColorsForAppearance(
  theme: ThemeDefinition,
  appearance: ThemeAppearance,
): ThemeColors | null {
  if (theme.appearance === appearance) return theme.colors;
  return theme.variants?.[appearance] ?? null;
}
