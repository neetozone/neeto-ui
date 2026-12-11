import React, { forwardRef } from "react";

import { Link, useLocation } from "react-router";

import { getLinkProps } from "utils";

// A v6 Link that takes `to` and `innerRef` the way the v5 one did.
const RouterLink = forwardRef(({ to, innerRef, ...otherProps }, ref) => {
  const { pathname } = useLocation();

  return (
    <Link
      {...getLinkProps(to, pathname)}
      ref={ref || innerRef}
      {...otherProps}
    />
  );
});

RouterLink.displayName = "RouterLink";

export default RouterLink;
