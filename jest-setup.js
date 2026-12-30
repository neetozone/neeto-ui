/* eslint-disable no-undef */
import { TextDecoder, TextEncoder } from "util";

import "@testing-library/jest-dom";
import failOnConsole from "jest-fail-on-console";
import { MotionGlobalConfig } from "framer-motion";

import { initializeI18n } from "components/TranslationProvider/i18n";

import { failOnConsoleOptions } from "./jest-config/config";

// framer-motion 12 never finishes exit animations in jsdom, so AnimatePresence
// keeps closed elements mounted. Skip animations in tests.
MotionGlobalConfig.skipAnimations = true;

// React Router 7 uses these when it loads, and jsdom doesn't provide them.
Object.assign(global, { TextDecoder, TextEncoder });

// Fixes element.getTotalLength is not a function. Refer: https://github.com/framer/motion/issues/204
if (!SVGElement.prototype.getTotalLength) {
  SVGElement.prototype.getTotalLength = () => 1;
}

//Fixes ReferenceError: ResizeObserver is not defined
global.ResizeObserver = require("resize-observer-polyfill");

//Fixes TypeError: window.matchMedia is not a function
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: jest.fn(), // Deprecated
    removeListener: jest.fn(), // Deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })),
});

//Fixes TypeError: errorFormElement?.scrollIntoView is not a function
Element.prototype.scrollIntoView = jest.fn();

Element.prototype.scrollTo = jest.fn();
HTMLCanvasElement.prototype.getContext = jest.fn();
window.scrollTo = jest.fn();

// Fixes "Not implemented: window.getComputedStyle" for Ant Design components
window.getComputedStyle = jest.fn().mockImplementation(element => {
  const style = element.style || {};

  return {
    getPropertyValue: jest.fn(prop => {
      if (prop === "visibility") return style.visibility || "visible";

      if (prop === "display") return style.display || "block";

      return style[prop] || "";
    }),
    setProperty: jest.fn(),
    visibility: style.visibility || "visible",
    display: style.display || "block",
  };
});

failOnConsole(failOnConsoleOptions);
initializeI18n();
