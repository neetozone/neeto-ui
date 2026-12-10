import { preprocessForSerialization } from "neetocist";
import { parse, stringify } from "qs";
import { complement, equals, isEmpty, omit, pipe, toPairs } from "ramda";
import { parsePath, resolvePath } from "react-router-dom-v5-compat";

// eslint-disable-next-line import/extensions
import en from "src/translations/en.json";

import dayjs from "./dayjs";
import i18next from "i18next";

const getEnTranslationValue = translationKey =>
  translationKey.split(".").reduce((acc, key) => acc[key], en);

const getScrollbarWidth = () => {
  const parentDiv = document.createElement("div");
  parentDiv.style.visibility = "hidden";
  parentDiv.style.overflow = "scroll";
  document.body.appendChild(parentDiv);
  const childDiv = document.createElement("div");
  parentDiv.appendChild(childDiv);
  const scrollbarWidth = parentDiv.offsetWidth - childDiv.offsetWidth;
  parentDiv?.parentNode?.removeChild(parentDiv);

  return scrollbarWidth;
};

// The v5 Link resolved a relative path against the current URL, like an anchor
// does, while the v6 one resolves it against the matched route.
const resolveRelativePathname = (pathname, currentPathname) => {
  if (!pathname || pathname.startsWith("/")) return pathname;

  const directory = currentPathname.slice(
    0,
    currentPathname.lastIndexOf("/") + 1
  );
  const resolved = resolvePath(pathname, directory).pathname;
  const endsWithDotSegment = /(^|\/)\.\.?$/.test(pathname);

  return endsWithDotSegment && !resolved.endsWith("/")
    ? `${resolved}/`
    : resolved;
};

export const getTimezoneAppliedDateTime = inputDateTime => {
  const timezoneAppliedDateTime = date =>
    date && typeof date.format === "function"
      ? dayjs(date.format("YYYY-MM-DD HH:mm:ss"))
      : null;

  return Array.isArray(inputDateTime)
    ? inputDateTime.map(timezoneAppliedDateTime)
    : timezoneAppliedDateTime(inputDateTime);
};

export const noop = () => {};

export const hyphenize = input => {
  const fallbackString = "nui";

  if (typeof input === "number") return String(input);

  if (input && typeof input === "string" && input.replace) {
    return input
      .replace(/[\s_]/g, "-")
      .replace(/([a-z])([A-Z])/g, "$1-$2")
      .replace(/-+/g, "-")
      .toLowerCase();
  }

  return fallbackString;
};

export const getValidDayjsValue = value => {
  if (Array.isArray(value)) {
    return value.map(date => {
      if (!date) return null;

      const parsed = dayjs(date);

      return parsed.isValid() ? parsed : null;
    });
  }

  if (!value) return value;

  const parsed = dayjs(value);

  return parsed.isValid() ? parsed : null;
};

export class UniqueArray {
  constructor() {
    this.array = [];
  }

  add(item) {
    if (this.array.some(equals(item))) return false;
    this.array.push(item);

    return true;
  }

  remove(item) {
    this.array = this.array.filter(complement(equals(item)));
  }
}

export const trapFocusOnFocusableElements = ref => {
  const focusableElements =
    'button,[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

  const firstFocusableElement =
    ref?.current?.querySelectorAll(focusableElements)[0];
  const focusableContent = ref?.current?.querySelectorAll(focusableElements);
  const lastFocusableElement = focusableContent[focusableContent?.length - 1];

  const onKeyDown = e => {
    const isTabPressed = e.key === "Tab" || e.keyCode === 9;
    if (!isTabPressed) {
      return;
    }

    if (e.shiftKey) {
      if (document.activeElement === firstFocusableElement) {
        lastFocusableElement.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === lastFocusableElement) {
        firstFocusableElement.focus();
        e.preventDefault();
      }
    }
  };

  document.addEventListener("keydown", onKeyDown);

  return () => document.removeEventListener("keydown", onKeyDown);
};

export const focusFirstFocusableElement = ref => {
  const focusableElements =
    'button,[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

  const firstFocusableElement =
    ref?.current?.querySelectorAll(focusableElements)[0];

  firstFocusableElement?.focus();
};

export const hideScrollAndAddMargin = () => {
  if (!document.body) return;

  const scrollbarWidth = getScrollbarWidth();
  document.body.style.overflow = "hidden";
  document.body.style.marginRight = `${scrollbarWidth}px`;
};

export const showScrollAndRemoveMargin = () => {
  if (!document.body) return;

  document.body.style.overflow = "auto";
  document.body.style.marginRight = "0px";
};

export const ANT_DESIGN_GLOBAL_TOKEN_OVERRIDES = {
  colorBgContainer: "rgb(var(--neeto-ui-white))",
  colorBorder: "rgb(var(--neeto-ui-gray-300))",
  colorBorderSecondary: "rgb(var(--neeto-ui-gray-200))",
  colorFillAlter: "rgb(var(--neeto-ui-gray-100))",
  colorFillContent: "rgb(var(--neeto-ui-gray-100))",
  colorFillSecondary: "rgb(var(--neeto-ui-gray-100))",
  colorIcon: "rgb(var(--neeto-ui-gray-700))",
  colorIconHover: "rgb(var(--neeto-ui-gray-800))",
  colorLink: "rgb(var(--neeto-ui-primary-500))",
  colorLinkActive: "rgb(var(--neeto-ui-primary-800))",
  colorLinkHover: "rgb(var(--neeto-ui-primary-600))",
  colorPrimary: "rgb(var(--neeto-ui-primary-500))",
  colorSplit: "rgb(var(--neeto-ui-gray-100))",
  colorText: "rgb(var(--neeto-ui-gray-800))",
  colorTextDescription: "rgb(var(--neeto-ui-gray-700))",
  colorTextDisabled: "rgb(var(--neeto-ui-gray-600))",
  colorTextHeading: "rgb(var(--neeto-ui-black))",
  colorTextPlaceholder: "rgb(var(--neeto-ui-gray-500))",
  controlItemBgActive: "rgb(var(--neeto-ui-primary-100))",
  controlItemBgActiveHover: "rgb(var(--neeto-ui-pastel-purple))",
  controlItemBgHover: "rgb(var(--neeto-ui-gray-100))",
};

// Returns the v6 Link props that behave like the v5 `to`. The v5 Link also took
// the state inside a `to` object, while the v6 one takes it as a separate prop
// and ignores it there.
export const getLinkProps = (to, currentPathname) => {
  if (typeof to === "string") {
    const path = parsePath(to);
    const pathname = resolveRelativePathname(path.pathname, currentPathname);

    return { to: pathname === path.pathname ? to : { ...path, pathname } };
  }

  if (typeof to !== "object" || to === null) return { to };

  const { state, ...path } = to;
  const pathname = resolveRelativePathname(path.pathname, currentPathname);
  const linkProps = { to: { ...path, pathname } };

  return "state" in to ? { ...linkProps, state } : linkProps;
};

// Matches the way the v5 NavLink did: a prefix match on whole segments unless
// exact, an optional trailing slash unless strict, and case insensitive unless
// sensitive. Returns the v5 match object, or null.
export const matchV5Path = (
  pathname,
  toPathname,
  { exact = false, strict = false, sensitive = false } = {}
) => {
  if (!toPathname) return null;

  const normalize = value => (sensitive ? value : value.toLowerCase());
  const current = normalize(pathname);
  const endsWithSlash = toPathname.endsWith("/");
  const path =
    !strict && endsWithSlash
      ? normalize(toPathname.slice(0, -1))
      : normalize(toPathname);

  if (current === path || (!strict && current === `${path}/`)) {
    return { path: toPathname, url: pathname, isExact: true, params: {} };
  }

  const prefix = strict && endsWithSlash ? path : `${path}/`;
  if (exact || !current.startsWith(prefix)) return null;

  return {
    path: toPathname,
    url: pathname.slice(0, path.length) || "/",
    isExact: false,
    params: {},
  };
};

export const getQueryParams = (options = {}) =>
  parse(location.search, { ignoreQueryPrefix: true, ...options });

export const buildUrl = (route, params) => {
  const placeHolders = [];
  toPairs(params).forEach(([key, value]) => {
    if (!route.includes(`:${key}`)) return;
    placeHolders.push(key);
    route = route.replace(`:${key}`, encodeURIComponent(value));
  });

  const queryParams = pipe(
    omit(placeHolders),
    preprocessForSerialization,
    stringify
  )(params);

  return isEmpty(queryParams) ? route : `${route}?${queryParams}`;
};

export const getLocale = (i18n, t, translationKey) => {
  if (isEmpty(i18n)) return getEnTranslationValue(translationKey);

  return i18n.exists(translationKey)
    ? t(translationKey)
    : getEnTranslationValue(translationKey);
};

export const setToLocalStorage = (key, value) => {
  try {
    // eslint-disable-next-line @bigbinary/neeto/no-local-storage
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage access can fail due to private browsing mode or storage restrictions
  }
};

export const removeFromLocalStorage = key => {
  try {
    // eslint-disable-next-line @bigbinary/neeto/no-local-storage
    localStorage.removeItem(key);
  } catch {
    // localStorage access can fail due to private browsing mode or storage restrictions
  }
};

export const getFromLocalStorage = (key, defaultValue) => {
  try {
    // eslint-disable-next-line @bigbinary/neeto/no-local-storage
    const storedValue = localStorage.getItem(key);

    return storedValue ? JSON.parse(storedValue) : defaultValue;
  } catch {
    // localStorage access can fail due to private browsing mode or storage restrictions
    return defaultValue;
  }
};

export const getContentDir = () => (i18next.language ? i18next.dir() : "ltr");

export { dayjs };
