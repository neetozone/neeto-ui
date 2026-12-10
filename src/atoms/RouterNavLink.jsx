import React, { forwardRef } from "react";

import classnames from "classnames";
import { Link, useLocation } from "react-router-dom-v5-compat";

import { getLinkProps, matchV5Path } from "utils";

// A v6 Link that marks itself active the way the v5 NavLink did. The v6
// NavLink matches differently, for example a link to "/" is never active on
// nested pages, and has no `activeStyle`, `isActive`, `strict` or `sensitive`.
const RouterNavLink = forwardRef(
  (
    {
      to,
      exact,
      end,
      strict = false,
      sensitive,
      caseSensitive,
      isActive: isActiveProp,
      activeClassName = "active",
      activeStyle,
      className,
      style,
      "aria-current": ariaCurrent = "page",
      innerRef,
      ...otherProps
    },
    ref
  ) => {
    const location = useLocation();
    const linkProps = getLinkProps(to, location.pathname);
    const toPathname =
      typeof linkProps.to === "string"
        ? linkProps.to.split(/[?#]/)[0] || location.pathname
        : linkProps.to?.pathname || location.pathname;

    const match = matchV5Path(location.pathname, toPathname, {
      exact: exact ?? end,
      strict,
      sensitive: sensitive ?? caseSensitive,
    });

    const isActive = Boolean(
      isActiveProp ? isActiveProp(match, location) : match
    );

    const resolvedClassName =
      typeof className === "function" ? className({ isActive }) : className;

    const resolvedStyle =
      typeof style === "function" ? style({ isActive }) : style;

    return (
      <Link
        {...linkProps}
        aria-current={isActive ? ariaCurrent : undefined}
        ref={ref || innerRef}
        style={isActive ? { ...resolvedStyle, ...activeStyle } : resolvedStyle}
        className={classnames(resolvedClassName, {
          [activeClassName]: isActive,
        })}
        {...otherProps}
      />
    );
  }
);

RouterNavLink.displayName = "RouterNavLink";

export default RouterNavLink;
